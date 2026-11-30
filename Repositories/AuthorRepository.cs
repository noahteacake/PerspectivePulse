using Dapper;
using Microsoft.Data.SqlClient;
using PerspectivePulse.Models;

namespace PerspectivePulse.Repositories
{
    public class AuthorRepository : IAuthorRepository
    {
        private readonly string _connectionString;

        public AuthorRepository(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
        }

        public async Task<IEnumerable<AuthorRecord>> GetByNormalizedNamesAsync(IEnumerable<string> normalizedNames)
        {
            var nameList = normalizedNames.Distinct().ToList();
            if (!nameList.Any()) return Enumerable.Empty<AuthorRecord>();

            const string sql = @"
            SELECT 
                a.AuthorId,
                a.FullName,
                a.NormalizedName,
                a.Gender,
                a.RaceEthnicity,
                a.NationalityOrRegion,
                a.BirthYear,
                a.IsAbleBodied,
                a.IsLGBT,
                a.ReligiousAffiliationId,
                r.Name AS ReligiousAffiliationName,
                a.OriginClassId,
                oc.Name AS OriginClassName,
                a.AdultClassId,
                ac.Name AS AdultClassName,
                a.DataSource,
                a.IsVerified,
                a.CreatedAt,
                a.ModifiedDate,
                a.ModifiedNotes
            FROM Authors a
            LEFT JOIN ReligiousAffiliations r ON a.ReligiousAffiliationId = r.ReligiousAffiliationId
            LEFT JOIN SocioeconomicClasses oc ON a.OriginClassId = oc.SocioeconomicClassId
            LEFT JOIN SocioeconomicClasses ac ON a.AdultClassId = ac.SocioeconomicClassId
            WHERE a.NormalizedName IN @Names;";

            using var connection = new SqlConnection(_connectionString);
            return await connection.QueryAsync<AuthorRecord>(sql, new { Names = nameList });
        }

        public async Task InsertAuthorsAsync(IEnumerable<AuthorRecord> authors)
        {
            const string sql = @"
            IF NOT EXISTS (SELECT 1 FROM Authors WHERE NormalizedName = @NormalizedName)
            BEGIN
                INSERT INTO Authors (
                    FullName,
                    NormalizedName,
                    Gender,
                    RaceEthnicity,
                    NationalityOrRegion,
                    BirthYear,
                    IsAbleBodied,
                    IsLGBT,
                    ReligiousAffiliationId,
                    OriginClassId,
                    AdultClassId,
                    DataSource,
                    IsVerified
                )
                VALUES (
                    @FullName,
                    @NormalizedName,
                    @Gender,
                    @RaceEthnicity,
                    @NationalityOrRegion,
                    @BirthYear,
                    @IsAbleBodied,
                    @IsLGBT,
                    @ReligiousAffiliationId,
                    @OriginClassId,
                    @AdultClassId,
                    @DataSource,
                    @IsVerified
                );
            END";

            using var connection = new SqlConnection(_connectionString);
            await connection.ExecuteAsync(sql, authors);
        }

        public async Task InsertSuggestedEditAsync(SuggestedEditRequest edit)
        {
            const string sql = @"
            INSERT INTO SuggestedEdits (
                AuthorName,
                SuggestedGender,
                SuggestedRaceEthnicity,
                SuggestedNationalityOrRegion,
                SuggestedBirthYear,
                SuggestedIsAbleBodied,
                SuggestedIsLGBT,
                SuggestedReligiousAffiliationId,
                SuggestedOriginClassId,
                SuggestedAdultClassId,
                Notes
            )
            VALUES (
                @AuthorName,
                @SuggestedGender,
                @SuggestedRaceEthnicity,
                @SuggestedNationalityOrRegion,
                @SuggestedBirthYear,
                @SuggestedIsAbleBodied,
                @SuggestedIsLGBT,
                @SuggestedReligiousAffiliationId,
                @SuggestedOriginClassId,
                @SuggestedAdultClassId,
                @Notes
            );";

            using var connection = new SqlConnection(_connectionString);
            await connection.ExecuteAsync(sql, edit);
        }

        public async Task<IEnumerable<LookupOption>> GetReligiousAffiliationsAsync()
        {
            const string sql = @"
            SELECT ReligiousAffiliationId AS Id, Name 
            FROM ReligiousAffiliations 
            ORDER BY ReligiousAffiliationId;";

            using var connection = new SqlConnection(_connectionString);
            return await connection.QueryAsync<LookupOption>(sql);
        }

        public async Task<IEnumerable<LookupOption>> GetSocioeconomicClassesAsync()
        {
            const string sql = @"
            SELECT SocioeconomicClassId AS Id, Name 
            FROM SocioeconomicClasses 
            ORDER BY SocioeconomicClassId;";

            using var connection = new SqlConnection(_connectionString);
            return await connection.QueryAsync<LookupOption>(sql);
        }
    }
}
