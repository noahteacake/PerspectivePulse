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
            Analyze the following curriculum/syllabus text and extract every unique real-world author, scholar, historical figure, or creator referenced (do NOT include fictional characters, cities, or the course instructor if listed at the top).
            
            STRICT EXCLUSIONS (Do NOT extract):
            - Translators, anthology editors, compilers, or writers of introductions/forewords (e.g., for "Homer, translated by Emily Wilson", extract ONLY Homer).
            - Fictional or mythological characters.
            - Geographic locations, publishers, or universities.
            - The course instructor or teaching assistants listed in the syllabus header.
            For each person, provide accurate biographical metadata based on public historical record. If a detail is unknown or not publicly documented, use null (or 1 for Unknown IDs).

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
                  "fullName": "Standardized Full Name (e.g., W.E.B. Du Bois)",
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
}
