using System.Net;
using System.Text;
using System.Text.Json;
using PerspectivePulse.Models;

namespace PerspectivePulse.Services;

public class GeminiService : IGeminiService
{
    private readonly HttpClient _httpClient;
    private readonly string _apiKey;
    private readonly string _model;

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public GeminiService(HttpClient httpClient, IConfiguration configuration)
    {
        _httpClient = httpClient;
        _apiKey = configuration["Gemini:ApiKey"]?.Trim()
            ?? throw new InvalidOperationException("Gemini:ApiKey is missing from User Secrets or configuration.");

        var configuredModel = configuration["Gemini:Model"]?.Trim();
        _model = string.IsNullOrWhiteSpace(configuredModel) ? "gemini-3.8-flash" : configuredModel;
    }

    public async Task<List<GeminiAuthorDto>> ExtractAndClassifyAuthorsAsync(string scrubbedText)
    {
        if (string.IsNullOrWhiteSpace(scrubbedText))
            return new List<GeminiAuthorDto>();

        var prompt = $$"""
            Analyze the following curriculum/syllabus text and extract every unique real-world author, scholar, filmmaker, speaker, or creator referenced in the readings, media, and course materials.

            CRITICAL EXTRACTION & DISAMBIGUATION RULES:
            1. **Include All Creators & Media Formats:** Extract authors of books, articles, films/documentaries, videos, websites, and instructor-authored readings listed in the bibliography/materials (e.g., for "Lee, M. (2013). If these Halls could Talk. Stirfry Productions", identify filmmaker Lee Mun Wah).
            2. **Verify First Names Against the Work Title:** When a citation uses only a first initial (e.g., "Chandler-Ward, J."), you MUST use the accompanying work title ("Learning and Teaching While White") to verify the exact real-world creator (Jenna Chandler-Ward). Do NOT guess a common first name if unverified; if the exact individual cannot be confirmed from the title, return the name as cited (e.g., "J. Chandler-Ward") and set unknown biographical fields to null / 1.
            3. **Handle Cultural Name Orders:** Correctly resolve non-Western or uninverted names (such as East Asian family-name-first conventions like Lee Mun Wah) to their recognized public full name.
            4. **Strip Academic Credentials & Citation Artifacts:** Clean `fullName` of all titles, degrees, suffixes, and punctuation artifacts (e.g., strip "PhD", "PHD", "LM", "Dr.", "Jr."—extract "Moore, Tabitha. (2026) wrote this document PHD LM" as "Tabitha Moore").

            STRICT EXCLUSIONS (Do NOT extract):
            - Translators, anthology editors, compilers, or writers of introductions/forewords (e.g., for "Homer, translated by Emily Wilson", extract ONLY Homer).
            - Fictional or mythological characters.
            - Geographic locations, publishers, production companies, or universities.
            - The course instructor or teaching assistants ONLY when listed in the syllabus header/metadata—DO extract them if they appear as an authored work in the reading/materials list.

            For each person, provide accurate biographical metadata based on public historical record. Never fabricate or guess demographics—if a detail is unknown or not publicly documented, use "Unknown" for strings, null for booleans/integers, or 1 for Unknown IDs.

            Use these exact ID mappings:
            ReligiousAffiliationId:
            1 = Unknown / Unspecified
            2 = None / Secular / Atheist / Agnostic
            3 = Christianity
            4 = Islam
            5 = Judaism
            6 = Hinduism
            7 = Buddhism
            8 = Sikhism
            9 = Indigenous / Traditional
            10 = Other

            OriginClassId & AdultClassId (Socioeconomic Class):
            1 = Unknown / Unspecified
            2 = Working Class / Low Income
            3 = Middle Class
            4 = Upper Class / Wealthy
            5 = Aristocracy / Nobility

            Return ONLY valid JSON matching this exact schema:
            {
              "authors": [
                {
                  "fullName": "Standardized Full Name without titles or credentials (e.g., W.E.B. Du Bois)",
                  "citedWorkTitle": "Title of the referenced work from the syllabus used to verify identity",
                  "gender": "Male | Female | Non-binary | Unknown",
                  "raceEthnicity": "White | Black | Hispanic/Latino | Asian | Indigenous | Middle Eastern/North African | Multiracial | Unknown",
                  "nationalityOrRegion": "Any standardized modern country name (e.g., United States, United Kingdom, Japan, Brazil, Nigeria, Greece). Use a broader region only if no single modern country applies.",
                  "birthYear": 1868,
                  "isAbleBodied": true,
                  "isLGBT": false,
                  "religiousAffiliationId": 1,
                  "originClassId": 2,
                  "adultClassId": 3
                }
              ]
            }

            Notes:
            - Always use full, consistent modern country names (e.g., "United States" not "USA", "United Kingdom" not "England" or "UK"). Any country in the world is valid.
            - Use negative integers for BCE birthYear (e.g., -384 for Aristotle).
            - isAbleBodied: true if no known disability, false if known physical/mental disability, null if unknown.
            - isLGBT: true if openly/historically documented LGBTQ+ (if gender is "Non-binary", isLGBT must always be true), false if cisgender/heterosexual, null if unknown.

            Syllabus Text:
            {{scrubbedText}}
         """;


        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[] { new { text = prompt } }
                }
            },
            generationConfig = new
            {
                responseMimeType = "application/json",
                temperature = 0.1
            }
        };

        var modelsToTry = new[] { _model, "gemini-3.5-flash-lite", "gemini-4-hydrogen" }.Distinct().ToList();
        string? responseJson = null;
        HttpStatusCode lastStatus = HttpStatusCode.ServiceUnavailable;

        var jsonPayload = JsonSerializer.Serialize(requestBody);

        foreach (var candidateModel in modelsToTry)
        {
            for (int attempt = 1; attempt <= 2; attempt++)
            {
                using var content = new StringContent(jsonPayload, Encoding.UTF8, "application/json");

                var sub = "generativelanguage";
                var domain = "googleapis.com";
                var version = "v1beta";
                var url = $"https://{sub}.{domain}/{version}/models/{candidateModel}:generateContent?key={_apiKey}";

                var response = await _httpClient.PostAsync(new Uri(url), content);
                responseJson = await response.Content.ReadAsStringAsync();
                lastStatus = response.StatusCode;

                if (response.IsSuccessStatusCode)
                    break;

                // Retry on transient 503 (High Demand) or 429 (Rate Limit)
                if ((response.StatusCode == HttpStatusCode.ServiceUnavailable ||
                     response.StatusCode == HttpStatusCode.TooManyRequests) && attempt < 2)
                {
                    await Task.Delay(1500);
                    continue;
                }

                break;
            }

            if (lastStatus == HttpStatusCode.OK && !string.IsNullOrWhiteSpace(responseJson))
                break;
        }

        if (lastStatus != HttpStatusCode.OK || string.IsNullOrWhiteSpace(responseJson))
        {
            throw new HttpRequestException($"Gemini API Error ({lastStatus}): {responseJson}");
        }

        using var doc = JsonDocument.Parse(responseJson);
        var rawTextJson = doc.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString();

        if (string.IsNullOrWhiteSpace(rawTextJson))
            return new List<GeminiAuthorDto>();

        var parsed = JsonSerializer.Deserialize<GeminiExtractionResult>(rawTextJson, JsonOptions);
        return parsed?.Authors ?? new List<GeminiAuthorDto>();
    }

    public async Task<GeminiAuthorDto?> EnrichAuthorAsync(
        string authorName,
        string workTitle)
    {
        if (string.IsNullOrWhiteSpace(authorName))
        {
            throw new ArgumentException(
                "An author name is required.",
                nameof(authorName));
        }

        if (string.IsNullOrWhiteSpace(workTitle))
        {
            throw new ArgumentException(
                "A work title is required.",
                nameof(workTitle));
        }

        var prompt = $$"""
            Identify the real-world creator associated with this syllabus citation.

            Author as cited: {{authorName.Trim()}}
            Work title: {{workTitle.Trim()}}

            The citation may be a book, article, film, documentary, video,
            website, lecture, or other media. It may use an inverted name or
            only a first initial, such as "Lee, M.".

            Use both the author citation and the work title to resolve the
            individual. Do not require an ISBN or book metadata match.

            If the exact person cannot be verified, preserve the cited author
            string and use "Unknown" or null for unsupported demographic fields.
            Never treat a publisher, production company, university, or location
            as the creator.

            Return only valid JSON with this shape:
            {
              "authors": [
                {
                  "fullName": "Resolved creator name",
                  "citedWorkTitle": "Work title",
                  "gender": "Male | Female | Non-binary | Unknown",
                  "raceEthnicity": "White | Black | Hispanic/Latino | Asian | Indigenous | Middle Eastern/North African | Multiracial | Unknown",
                  "nationalityOrRegion": "Country or region",
                  "birthYear": null,
                  "isAbleBodied": null,
                  "isLGBT": null,
                  "religiousAffiliationId": 1,
                  "originClassId": 1,
                  "adultClassId": 1
                }
              ]
            }
            """;

        var requestBody = new
        {
            contents = new[]
            {
                new
                {
                    parts = new[]
                    {
                        new
                        {
                            text = prompt
                        }
                    }
                }
            },
            generationConfig = new
            {
                responseMimeType = "application/json",
                temperature = 0.1
            }
        };

        var modelsToTry = new[]
        {
            _model,
            "gemini-3.5-flash-lite",
            "gemini-4-hydrogen"
        }
        .Distinct()
        .ToList();

        string? responseJson = null;
        HttpStatusCode lastStatus = HttpStatusCode.ServiceUnavailable;
        var jsonPayload = JsonSerializer.Serialize(requestBody);

        foreach (var candidateModel in modelsToTry)
        {
            for (var attempt = 1; attempt <= 2; attempt++)
            {
                using var content = new StringContent(
                    jsonPayload,
                    Encoding.UTF8,
                    "application/json");

                var url =
                    $"https://generativelanguage.googleapis.com/v1beta/models/" +
                    $"{candidateModel}:generateContent?key={_apiKey}";

                var response = await _httpClient.PostAsync(url, content);
                responseJson = await response.Content.ReadAsStringAsync();
                lastStatus = response.StatusCode;

                if (response.IsSuccessStatusCode)
                {
                    break;
                }

                if ((response.StatusCode == HttpStatusCode.ServiceUnavailable ||
                     response.StatusCode == HttpStatusCode.TooManyRequests) &&
                    attempt < 2)
                {
                    await Task.Delay(1500);
                    continue;
                }

                break;
            }

            if (lastStatus == HttpStatusCode.OK &&
                !string.IsNullOrWhiteSpace(responseJson))
            {
                break;
            }
        }

        if (lastStatus != HttpStatusCode.OK ||
            string.IsNullOrWhiteSpace(responseJson))
        {
            throw new HttpRequestException(
                $"Gemini API Error ({lastStatus}): {responseJson}");
        }

        using var document = JsonDocument.Parse(responseJson);

        var rawTextJson = document.RootElement
            .GetProperty("candidates")[0]
            .GetProperty("content")
            .GetProperty("parts")[0]
            .GetProperty("text")
            .GetString();

        if (string.IsNullOrWhiteSpace(rawTextJson))
        {
            return null;
        }

        var parsed = JsonSerializer.Deserialize<GeminiExtractionResult>(
            rawTextJson,
            JsonOptions);

        return parsed?.Authors.FirstOrDefault();
    }
}
