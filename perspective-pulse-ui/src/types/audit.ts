export interface AuthorAuditItem {
    authorId: number;
    fullName: string;
    normalizedName: string;
    gender: string;
    raceEthnicity: string;
    nationalityOrRegion: string;
    birthYear: number | null;
    isAbleBodied: boolean | null;
    isLGBT: boolean | null;
    religiousAffiliationId: number;
    religiousAffiliationName: string;
    originClassId: number;
    originClassName: string;
    adultClassId: number;
    adultClassName: string;
    dataSource: string;
    isVerified: boolean;
    createdAt: string;
    modifiedDate: string | null;
    modifiedNotes: string | null;
}

export interface BreakdownStat {
    label: string;
    count: number;
    percentage: number;
}

export interface AuditResponse {
    fileName: string;
    totalUniqueAuthors: number;
    cacheHits: number;
    aiLookups: number;
    authors: AuthorAuditItem[];
    // Optional if your backend also returns pre-calculated breakdown dictionaries/arrays
    genderBreakdown?: Record<string, number>;
    raceEthnicityBreakdown?: Record<string, number>;
    religiousAffiliationBreakdown?: Record<string, number>;
    originClassBreakdown?: Record<string, number>;
    adultClassBreakdown?: Record<string, number>;
}
export interface LookupOption {
    id: number;
    name: string;
}

export interface AuditLookups {
    religions: LookupOption[];
    socioeconomicClasses: LookupOption[];
}

export interface SuggestedEditRequest {
    authorName: string;
    suggestedGender: string | null;
    suggestedRaceEthnicity: string | null;
    suggestedNationalityOrRegion: string | null;
    suggestedBirthYear: number | null;
    suggestedIsAbleBodied: boolean | null;
    suggestedIsLGBT: boolean | null;
    suggestedReligiousAffiliationId: number | null;
    suggestedOriginClassId: number | null;
    suggestedAdultClassId: number | null;
    notes: string | null;
}
