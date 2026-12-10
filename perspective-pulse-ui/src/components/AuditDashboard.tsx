import React, { useMemo, useState } from 'react';
import {
    Users,
    Info,
    //Database,
    Sparkles,
    CheckCircle2,
    Edit3,
    RotateCcw,
    Globe,
    Search,
} from 'lucide-react';
import type { AuditResponse, AuthorAuditItem, BreakdownStat } from '../types/audit';
import '../styles/AuditDashboard.css';
import { useRef } from 'react';
import { DownloadResultsButton } from './DownloadResultsButton';

interface AuditDashboardProps {
    result: AuditResponse;
    onReset: () => void;
    apiBaseUrl: string;
    onSelectAuthorForEdit: (author: AuthorAuditItem) => void;
}
function getBirthCentury(birthYear: number | null): string {
    if (!birthYear) return 'Unknown / Unspecified';
    if (birthYear < 0) {
        const century = Math.ceil(Math.abs(birthYear) / 100);
        return `${century}th Century BCE`;
    }
    const century = Math.ceil(birthYear / 100);
    const suffix =
        century % 100 >= 11 && century % 100 <= 13
            ? 'th'
            : century % 10 === 1
                ? 'st'
                : century % 10 === 2
                    ? 'nd'
                    : century % 10 === 3
                        ? 'rd'
                        : 'th';
    return `${century}${suffix} Century`;
}
interface DemographicCluster {
    key: string;
    profileLabel: string;
    authors: AuthorAuditItem[];
    differingTraits: string[];
}

interface HomogeneousAlert {
    category: string;
    onlyValue: string;
    missingExamples: string;
}

function findDemographicClusters(authors: AuthorAuditItem[]): DemographicCluster[] {
    const groups = new Map<string, AuthorAuditItem[]>();

    // Group strictly by Race + Gender so authors differing in Race or Gender are NEVER flagged as overlapping
    for (const author of authors) {
        const gender = author.gender || 'Unknown';
        const race = author.raceEthnicity || 'Unknown';
        const key = `${race}|${gender}`;

        const list = groups.get(key) ?? [];
        list.push(author);
        groups.set(key, list);
    }

    const clusters: DemographicCluster[] = [];

    for (const [key, group] of Array.from(groups.entries())) {
        if (group.length < 2) continue;

        const [race, gender] = key.split('|');
        const differingTraits: string[] = [];

        const distinctRegions = new Set(group.map((a) => a.nationalityOrRegion));
        const distinctReligions = new Set(group.map((a) => a.religiousAffiliationName));
        const distinctOriginClasses = new Set(group.map((a) => a.originClassName));
        const distinctAdultClasses = new Set(group.map((a) => a.adultClassName));

        if (distinctRegions.size > 1) differingTraits.push('Region');
        if (distinctReligions.size > 1) differingTraits.push('Religion');
        if (distinctOriginClasses.size > 1) differingTraits.push('Birth Class');
        if (distinctAdultClasses.size > 1) differingTraits.push('Adult Class');

        clusters.push({
            key,
            profileLabel: `${race} • ${gender}`,
            authors: group,
            differingTraits,
        });
    }

    return clusters.sort((a, b) => b.authors.length - a.authors.length);
}

function findHomogeneousCategories(authors: AuthorAuditItem[]): HomogeneousAlert[] {
    if (authors.length < 2) return [];

    const alerts: HomogeneousAlert[] = [];

    // 1. Standard 100% single-category checks (Ability, LGBTQ+, Gender, Race)
    const strictChecks: {
        category: string;
        values: string[];
        missingHint: (onlyVal: string) => string;
    }[] = [
            {
                category: 'Disability / Ability',
                values: authors.map((a) =>
                    a.isAbleBodied === true
                        ? 'Able-Bodied'
                        : a.isAbleBodied === false
                            ? 'Disabled'
                            : 'Unknown'
                ),
                missingHint: (val) =>
                    val === 'Able-Bodied' ? '0% Disabled authors' : '0% Able-Bodied authors',
            },
            {
                category: 'LGBTQ+ Identity',
                values: authors.map((a) =>
                    a.isLGBT === true ? 'LGBTQ+' : a.isLGBT === false ? 'Non-LGBTQ+' : 'Unknown'
                ),
                missingHint: (val) =>
                    val === 'Non-LGBTQ+' ? '0% LGBTQ+ authors' : '0% Non-LGBTQ+ authors',
            },
            {
                category: 'Gender',
                values: authors.map((a) => a.gender || 'Unknown'),
                missingHint: (val) => `100% ${val} — no other gender perspectives`,
            },
            {
                category: 'Race & Ethnicity',
                values: authors.map((a) => a.raceEthnicity || 'Unknown'),
                missingHint: (val) => `100% ${val} — no racial/ethnic variance`,
            },
        ];

    for (const check of strictChecks) {
        const distinct = Array.from(new Set(check.values));
        if (distinct.length === 1 && distinct[0] !== 'Unknown') {
            alerts.push({
                category: check.category,
                onlyValue: distinct[0],
                missingExamples: check.missingHint(distinct[0]),
            });
        }
    }

    // 2. Adult Socioeconomic Class: Flag if Working Class / Low-Income is 0% (catches Middle + Upper only)
    const knownAdultClasses = authors
        .map((a) => a.adultClassName)
        .filter((c): c is string => Boolean(c) && !c.toLowerCase().includes('unknown'));

    if (knownAdultClasses.length >= 2) {
        const hasWorkingOrLow = knownAdultClasses.some((c) =>
            /working|low|poverty/i.test(c)
        );
        const distinctClasses = Array.from(new Set(knownAdultClasses));

        if (!hasWorkingOrLow) {
            alerts.push({
                category: 'Adult Socioeconomic Class',
                onlyValue: distinctClasses.join(' & '),
                missingExamples: '0% Working-Class or Low-Income authors represented',
            });
        }
    }

    // 3. Religious Affiliation: Evaluate among authors with publicly documented affiliations
    const knownReligions = authors
        .map((a) => a.religiousAffiliationName)
        .filter(
            (r): r is string =>
                Boolean(r) && !/unknown|unspecified|none|agnostic|atheist|secular/i.test(r)
        );

    if (knownReligions.length >= 4) {
        const distinctReligions = Array.from(new Set(knownReligions));
        if (distinctReligions.length === 1) {
            alerts.push({
                category: 'Religious Affiliation',
                onlyValue: `${distinctReligions[0]} (documented)`,
                missingExamples: `Among authors with documented religious affiliations, 100% are ${distinctReligions[0]}`,
            });
        }
    }

    // 4. Nationality / Geographic Region: Flag concentration only when sample size >= 8
    if (authors.length >= 8) {
        const knownRegions = authors
            .map((a) => a.nationalityOrRegion)
            .filter((reg): reg is string => Boolean(reg) && !reg.toLowerCase().includes('unknown'));

        const distinctRegions = Array.from(new Set(knownRegions));
        if (distinctRegions.length > 0 && distinctRegions.length <= 2) {
            alerts.push({
                category: 'Nationality / Region',
                onlyValue: distinctRegions.join(' & '),
                missingExamples: `100% of authors come from ${distinctRegions.length} ${distinctRegions.length === 1 ? 'region' : 'regions'
                    } (${distinctRegions.join(', ')})`,
            });
        }
    }

    return alerts;
}


function computeBreakdown(
    authors: AuthorAuditItem[],
    selector: (a: AuthorAuditItem) => string
): BreakdownStat[] {
    const total = authors.length;
    if (total === 0) return [];

    const counts = new Map<string, number>();
    for (const author of authors) {
        const key = selector(author) || 'Unknown / Unspecified';
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Array.from(counts.entries())
        .map(([label, count]) => ({
            label,
            count,
            percentage: Math.round((count / total) * 1000) / 10,
        }))
        .sort((a, b) => b.count - a.count);
}
const EXPECTED_CATEGORIES: Record<string, string[]> = {
    gender: ['Male', 'Female', 'Non-Binary'],
    race: [
        'White',
        'Black / African American',
        'Hispanic / Latino',
        'Asian',
        'Indigenous',
        'Middle Eastern / North African',
    ],
    adultClass: [
        'Working Class / Low Income',
        'Middle Class',
        'Upper Class / Wealthy',
    ],
    originClass: [
        'Working Class / Low Income',
        'Middle Class',
        'Upper Class / Wealthy',
    ],
    religion: [ 'Christianity', 'Judaism', 'Islam',  'Hinduism',  'Buddhism', 'Sikhism', 'Indigenous / Traditional',
        'None / Secular / Atheist / Agnostic',
    ],
    ability: ['Able-Bodied', 'Disabled'],
    lgbt: ['Non-LGBTQ+', 'LGBTQ+'],
};
function formatSyllabusFilename(syllabusName?: string): string {
    if (!syllabusName || !syllabusName.trim()) {
        return 'perspective-pulse-results.png';
    }

    const cleanName = syllabusName
        .replace(/\.[^/.]+$/, '')           // Remove original extension (e.g., .pdf, .docx)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')        // Replace spaces & punctuation with hyphens
        .replace(/^-+|-+$/g, '');           // Trim leading/trailing hyphens

    return cleanName
        ? `${cleanName}-perspective-pulse.png`
        : 'perspective-pulse-results.png';
}
function getMissingTooltipText(
    categoryKey: string,
    stats: BreakdownStat[],
    totalAuthors: number
): string | null {
    const presentLabels = stats.map((s) => s.label.toLowerCase());

    if (categoryKey === 'region') {
        const knownRegions = stats.filter((s) => !s.label.toLowerCase().includes('unknown'));
        if (totalAuthors >= 8 && knownRegions.length > 0 && knownRegions.length <= 2) {
            return `Geographic concentration: All ${totalAuthors} authors represent only ${knownRegions.length} ${knownRegions.length === 1 ? 'country/region' : 'countries/regions'
                } (${knownRegions.map((r) => r.label).join(', ')}).`;
        }
        return null;
    }

    const expected = EXPECTED_CATEGORIES[categoryKey];
    if (!expected) return null;

    const missing = expected.filter(
        (exp) => !presentLabels.some((present) => present.includes(exp.split(' ')[0].toLowerCase()))
    );

    if (missing.length === 0) return null;
    return `Not represented in this syllabus: ${missing.join(', ')}.`;
}
const InfoTooltip: React.FC<{ text: string }> = ({ text }) => {
    const [visible, setVisible] = useState(false);

    return (
        <span
            className="position-relative d-inline-flex align-items-center ms-2"
            onMouseEnter={() => setVisible(true)}
            onMouseLeave={() => setVisible(false)}
        >
            <button
                type="button"
                className="btn btn-link p-0 text-muted d-inline-flex align-items-center border-0"
                onClick={() => setVisible((prev) => !prev)}
                onBlur={() => setVisible(false)}
                aria-label="Representation details"
            >
                <Info size={15} />
            </button>

            {visible && (
                <div
                    role="tooltip"
                    className="position-absolute bottom-100 start-50 translate-middle-x mb-2 p-2 rounded bg-body-tertiary text-white small shadow-sm"
                    style={{ width: '240px', zIndex: 1050, fontSize: '0.78rem', lineHeight: '1.35' }}
                >
                    {text}
                </div>
            )}
        </span>
    );
};

const BreakdownCard: React.FC<{
    title: string;
    subtitle?: string;
    tooltipText?: string | null;
    stats: BreakdownStat[];
    barColor: string;
}> = ({ title, subtitle, tooltipText, stats, barColor }) => (
    <div className="card border rounded-3 shadow-sm">
        <div className="card-body p-3 px-4 bg-body-tertiary">
            <div className="mb-3">
                <h3 className="h6 fw-semibold text-body d-flex align-items-center mb-0">
                    {title}
                    {tooltipText && <InfoTooltip text={tooltipText} />}
                </h3>
                {subtitle && (
                    <p className="text-muted small mb-0 mt-1" style={{ fontSize: '0.78rem' }}>
                        {subtitle}
                    </p>
                )}
            </div>
            <div className="d-flex flex-column gap-3">
                {stats.map((stat) => (
                    <div key={stat.label}>
                        <div className="d-flex justify-content-between small mb-1 text-secondary">
                            <span className="fw-medium text-body">{stat.label}</span>
                            <span className="text-muted">
                                {stat.count} ({stat.percentage}%)
                            </span>
                        </div>
                        <div className="progress breakdown-progress bg-body-tertiary rounded-pill">
                            <div
                                className="progress-bar rounded-pill"
                                role="progressbar"
                                style={{ width: `${stat.percentage}%`, backgroundColor: barColor }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </div>
);

export const AuditDashboard: React.FC<AuditDashboardProps> = ({
    result,
    onReset,
    apiBaseUrl,
    onSelectAuthorForEdit,
}) => {
    // 1. Track authors in local state so adding a missing author refreshes all charts immediately
    const [authors, setAuthors] = useState<AuthorAuditItem[]>(
        () => result.authors ?? []
    );

    React.useEffect(() => {
        // Intentional synchronization when a new audit result is loaded.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setAuthors(result.authors ?? []);
    }, [result.authors]);

    const breakdowns = useMemo(() => {
        return {
            gender: computeBreakdown(authors, (a) => a.gender),
            race: computeBreakdown(authors, (a) => a.raceEthnicity),
            region: computeBreakdown(authors, (a) => a.nationalityOrRegion),
            religion: computeBreakdown(authors, (a) => a.religiousAffiliationName),
            originClass: computeBreakdown(authors, (a) => a.originClassName),
            adultClass: computeBreakdown(authors, (a) => a.adultClassName),
            ability: computeBreakdown(authors, (a) =>
                a.isAbleBodied === true
                    ? 'Able-Bodied'
                    : a.isAbleBodied === false
                        ? 'Disabled'
                        : 'Unknown / Unspecified'
            ),
            lgbt: computeBreakdown(authors, (a) =>
                a.isLGBT === true
                    ? 'LGBTQ+'
                    : a.isLGBT === false
                        ? 'Non-LGBTQ+'
                        : 'Unknown / Unspecified'
            ),
            century: computeBreakdown(authors, (a) => getBirthCentury(a.birthYear))
        };
    }, [authors]);

    const [searchQuery, setSearchQuery] = useState('');
    const [onlyUnverified, setOnlyUnverified] = useState(false);

    const filteredAuthors = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return authors.filter((author) => {
            if (onlyUnverified && author.isVerified) {
                return false;
            }

            if (!query) return true;

            const searchableFields = [
                author.fullName,
                author.gender,
                author.raceEthnicity,
                author.nationalityOrRegion,
                author.religiousAffiliationName,
                author.originClassName,
                author.adultClassName,
                author.birthYear?.toString() ?? '',
            ];

            return searchableFields.some((field) =>
                field.toLowerCase().includes(query)
            );
        });
    }, [authors, searchQuery, onlyUnverified]);

    const { duplicateAuthors, demographicClusters, homogeneousAlerts } = useMemo(() => {
        const seen = new Map<string, { name: string; count: number }>();
        for (const a of authors) {
            const norm = a.normalizedName || a.fullName.toLowerCase();
            const existing = seen.get(norm);
            if (existing) {
                existing.count += 1;
            } else {
                seen.set(norm, { name: a.fullName, count: 1 });
            }
        }
        const duplicates = Array.from(seen.values()).filter((item) => item.count > 1);
        const clusters = findDemographicClusters(authors);
        const blindSpots = findHomogeneousCategories(authors);

        return {
            duplicateAuthors: duplicates,
            demographicClusters: clusters,
            homogeneousAlerts: blindSpots,
        };
    }, [authors]);

    // 3. Add Missing Author form state & handler INSIDE AuditDashboard
    const [showAddAuthor, setShowAddAuthor] = useState(false);
    const [authorName, setAuthorName] = useState('');
    const [workTitle, setWorkTitle] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [addError, setAddError] = useState<string | null>(null);
    const resultsRef = useRef<HTMLDivElement>(null);

    const handleAddAuthorSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setIsSubmitting(true);
        setAddError(null);

        try {
            const response = await fetch(`${apiBaseUrl}/api/audit/missing-author`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    authorName: authorName.trim(),
                    workTitle: workTitle.trim(),
                }),
            });

            if (!response.ok) {
                throw new Error('Failed to add author');
            }

            const data: { author: AuthorAuditItem } = await response.json();

            if (data.author) {
                setAuthors((previousAuthors) => {
                    const alreadyIncluded = previousAuthors.some(
                        (author) => author.authorId === data.author.authorId
                    );

                    return alreadyIncluded
                        ? previousAuthors
                        : [...previousAuthors, data.author];
                });
            }

            setAuthorName('');
            setWorkTitle('');
            setShowAddAuthor(false);
        } catch {
            setAddError('Could not resolve or add this author. Please check the details and try again.');
        } finally {
            setIsSubmitting(false);
        }
    };



    return (
        <div className="audit-dashboard">
            <div className="d-flex justify-content-end mb-3">
                <DownloadResultsButton
                    targetRef={resultsRef}
                    filename={formatSyllabusFilename(result.fileName)} // or syllabusTitle
                />
            </div>
            {/* Header */}
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-3 p-3 px-4 bg-body-tertiary border rounded-3">
                <div>
                    <span className="audit-eyebrow fw-semibold text-primary text-uppercase">Audit Report</span>
                    <h2 className="h5 fw-bold text-body mt-1 mb-0">{result.fileName}</h2>
                </div>

                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-2"
                    onClick={onReset}
                >
                    <RotateCcw size={14} /> Review Another Syllabus
                </button>
            </div>
            <div ref={resultsRef} className="p-4 rounded bg-body border">
            {/* KPI Metrics */}
            <div className="mb-3">
                <div className="d-inline-flex align-items-center gap-3 bg-body-tertiary border rounded-3 px-4 py-3">
                    <div className="d-flex align-items-center gap-2 text-muted small">
                        <Users size={16} className="text-primary" />
                        <span className="fw-semibold text-body">Unique Authors Analyzed:</span>
                    </div>
                    <div className="fs-4 fw-bold text-primary">{authors.length}</div>
                </div>
                {/*<div className="kpi-card">*/}
                {/*    <div className="kpi-label">*/}
                {/*        <Database size={16} color="#059669" /> DB Cache Hits*/}
                {/*    </div>*/}
                {/*    <div className="kpi-value kpi-value--green">{result.cacheHits}</div>*/}
                {/*</div>*/}

                {/*<div className="kpi-card">*/}
                {/*    <div className="kpi-label">*/}
                {/*        <Sparkles size={16} color="#7c3aed" /> New Gemini AI Lookups*/}
                {/*    </div>*/}
                {/*    <div className="kpi-value kpi-value--purple">{result.aiLookups}</div>*/}
                {/*</div>*/}
            </div>
            {/* Conditional Diversity Blind Spots, Duplicates & Similarity Insights */}
            {(duplicateAuthors.length > 0 ||
                demographicClusters.length > 0 ||
                homogeneousAlerts.length > 0) && (
                <div className="card border-warning-subtle bg-warning-subtle bg-opacity-25 mb-4">
                    <div className="card-body py-3 px-4">
                        {/* 1. Zero-Variance / Missing Demographics */}
                        {homogeneousAlerts.length > 0 && (
                            <div
                                className={
                                    duplicateAuthors.length > 0 || demographicClusters.length > 0
                                        ? 'mb-3 pb-3 border-bottom'
                                        : ''
                                }
                            >
                                <h4 className="h6 fw-bold text-body mb-1">
                                    Missing Demographic Representation ({homogeneousAlerts.length} uniform{' '}
                                    {homogeneousAlerts.length === 1 ? 'category' : 'categories'})
                                </h4>
                                <p className="small text-muted mb-2">
                                    These group(s) have zero representation across the syllabus:
                                </p>
                                <div className="d-flex flex-wrap gap-2">
                                    {homogeneousAlerts.map((alert) => (
                                        <span
                                            key={alert.category}
                                            className="badge rounded-pill text-bg-danger bg-opacity-10 text-danger border border-danger-subtle px-3 py-2 fw-medium"
                                        >
                                            <strong>{alert.category}:</strong> {alert.missingExamples}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 2. Repeated Authors */}
                        {duplicateAuthors.length > 0 && (
                            <div className={demographicClusters.length > 0 ? 'mb-3 pb-3 border-bottom' : ''}>
                                <h4 className="h6 fw-bold text-body mb-1">
                                    Repeated Authors Detected ({duplicateAuthors.length})
                                </h4>
                                <div className="d-flex flex-wrap gap-2">
                                    {duplicateAuthors.map((dup) => (
                                        <span key={dup.name} className="badge text-bg-warning">
                                            {dup.name} ({dup.count}x)
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* 3. Same Race & Gender Clusters */}
                        {demographicClusters.length > 0 && (
                            <div>
                                <h4 className="h6 fw-bold text-body mb-1">
                                    Overlapping Race & Gender Profiles ({demographicClusters.length})
                                </h4>
                                <p className="small text-muted mb-2">
                                    Authors sharing the same race/ethnicity and gender (differing only in secondary traits):
                                </p>
                                <div className="d-flex flex-column gap-2">
                                    {demographicClusters.map((cluster) => (
                                        <div
                                            key={cluster.key}
                                            className="bg-body-tertiary border rounded-3 px-3 py-2 d-flex flex-wrap justify-content-between align-items-center gap-2"
                                        >
                                            <div>
                                                <span className="fw-semibold small text-body">
                                                    {cluster.profileLabel}
                                                </span>
                                                <span className="text-muted small ms-2">
                                                    ({cluster.authors.map((a) => a.fullName).join(', ')})
                                                </span>
                                            </div>
                                            <span className="badge rounded-pill text-bg-body-primary border text-secondary">
                                                {cluster.differingTraits.length > 0
                                                    ? `Differs in: ${cluster.differingTraits.join(', ')}`
                                                    : 'Identical across all tracked traits'}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}


            {/* Breakdown Charts */}
            <div className="breakdown-grid">
                <BreakdownCard
                    title="Gender Representation"
                    tooltipText={getMissingTooltipText('gender', breakdowns.gender, authors.length)}
                    stats={breakdowns.gender}
                    barColor="#2563eb"
                />
                <BreakdownCard
                    title="Race & Ethnicity"
                    tooltipText={getMissingTooltipText('race', breakdowns.race, authors.length)}
                    stats={breakdowns.race}
                    barColor="#dc2626"
                />
                <BreakdownCard
                    title="Geographic Region / Nationality"
                    tooltipText={getMissingTooltipText('region', breakdowns.region, authors.length)}
                    stats={breakdowns.region}
                    barColor="#c026d3"
                />
                <BreakdownCard
                    title="Religious Affiliation"
                    tooltipText={getMissingTooltipText('religion', breakdowns.religion, authors.length)}
                    stats={breakdowns.religion}
                    barColor="#7c3aed"
                />
                <BreakdownCard
                    title="Socioeconomic Class at Birth"
                    tooltipText={getMissingTooltipText('originClass', breakdowns.originClass, authors.length)}
                    stats={breakdowns.originClass}
                    barColor="#059669"
                />
                <BreakdownCard
                    title="Adult Socioeconomic Class"
                    tooltipText={getMissingTooltipText('adultClass', breakdowns.adultClass, authors.length)}
                    stats={breakdowns.adultClass}
                    barColor="#d97706"
                />
                <BreakdownCard
                    title="Disability / Ability Status"
                    tooltipText={getMissingTooltipText('ability', breakdowns.ability, authors.length)}
                    stats={breakdowns.ability}
                    barColor="#0891b2"
                />
                <BreakdownCard
                    title="LGBTQ+"
                    tooltipText={getMissingTooltipText('lgbt', breakdowns.lgbt, authors.length)}
                    stats={breakdowns.lgbt}
                    barColor="#db2777"
                />
                <BreakdownCard
                    title="Historical Era (Birth Century)"
                    subtitle="Reflects author birth century to show the balance between historical canon and contemporary voices."
                    stats={breakdowns.century}
                    barColor="#4f46e5"
                />
            </div>

            {/* Bootstrap Authors Table */}
            <div className="card border rounded-3 overflow-hidden mt-4 mb-2">
                <div className="card-header border-bottom p-3 px-4 d-flex flex-wrap justify-content-between align-items-center gap-3">
                    <div>
                        <h3 className="h6 mb-1 fw-bold">
                            Extracted Authors ({filteredAuthors.length}
                            {filteredAuthors.length !== authors.length
                                ? ` of ${authors.length}`
                                : ''}
                            )
                        </h3>
                        <p className="text-muted small mb-0">
                            Spot an inaccuracy in the data? Click <strong>Suggest Edit</strong> to submit a correction.
                        </p>
                        <button
                            type="button"
                            className="btn btn-sm btn-outline-primary"
                            onClick={() => setShowAddAuthor((prev) => !prev)}
                        >
                            {showAddAuthor ? 'Cancel' : '+ Add missed author'}
                        </button>
                    </div>

                    {showAddAuthor && (
                        <form onSubmit={handleAddAuthorSubmit} className="card card-body bg-body-tertiary mt-3">
                            {addError && <div className="alert alert-danger py-1 px-2 small">{addError}</div>}

                            <div className="row g-2 align-items-end">
                                <div className="col-md-5">
                                    <label className="form-label small fw-semibold mb-1">Author name</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        value={authorName}
                                        onChange={(event) => setAuthorName(event.target.value)}
                                        placeholder="Lee, M."
                                        required
                                    />
                                </div>

                                <div className="col-md-5">
                                    <label className="form-label small fw-semibold mb-1">Work title</label>
                                    <input
                                        type="text"
                                        className="form-control form-control-sm"
                                        value={workTitle}
                                        onChange={(event) => setWorkTitle(event.target.value)}
                                        placeholder="If these Halls could Talk"
                                        required
                                    />
                                </div>

                                <div className="col-md-2">
                                    <button
                                        type="submit"
                                        className="btn btn-sm btn-primary w-100"
                                        disabled={isSubmitting}
                                    >
                                        {isSubmitting ? 'Refreshing…' : 'Add & Refresh'}
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {/* Search Input */}
                        <div className="input-group input-group-sm" style={{ width: '250px' }}>
                            <span className="input-group-text bg-body-tertiary">
                                <Search size={14} className="text-muted" />
                            </span>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Search name, region, religion..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary"
                                    onClick={() => setSearchQuery('')}
                                    title="Clear search"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        {/* Unverified Filter Toggle */}
                        <div className="form-check form-switch mb-0 ms-1">
                            <input
                                className="form-check-input"
                                type="checkbox"
                                id="unverifiedOnlySwitch"
                                checked={onlyUnverified}
                                onChange={(e) => setOnlyUnverified(e.target.checked)}
                            />
                            <label
                                className="form-check-label small text-muted"
                                htmlFor="unverifiedOnlySwitch"
                            >
                                Unreviewed only
                            </label>
                        </div>
                    </div>
                </div>

                <div className="table-responsive mb-4">
                    <table className="table table-hover align-middle mb-0 table-striped">
                        <thead>
                            <tr>
                                <th>Author</th>
                                <th>Gender</th>
                                <th>Race / Ethnicity</th>
                                <th><Globe size={13} className="text-muted" /> Region</th>
                                <th>Religion</th>
                                <th>Class (Birth to Adult)</th>
                                <th>Source</th>
                                <th className="text-end">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAuthors.length === 0 ? (
                                <tr>
                                    <td colSpan={8} className="text-center text-muted py-4">
                                        No authors match "{searchQuery}".
                                    </td>
                                </tr>
                            ) : (
                                filteredAuthors.map((author) => (
                                    <tr key={author.authorId}>
                                        <td>
                                            <div className="fw-semibold">{author.fullName}</div>
                                            {author.birthYear && (
                                                <small className="text-muted">
                                                    b. {author.birthYear}
                                                    {author.isLGBT ? ' • LGBTQ+' : ''}
                                                    {author.isAbleBodied === false ? ' • Disabled' : ''}
                                                </small>
                                            )}
                                        </td>
                                        <td>{author.gender}</td>
                                        <td>{author.raceEthnicity}</td>
                                        <td>
                                            <span className="d-inline-flex align-items-center gap-1">
                                                {author.nationalityOrRegion}
                                            </span>
                                        </td>
                                        <td>{author.religiousAffiliationName}</td>
                                        <td>
                                            {author.originClassName === author.adultClassName ? (
                                                <span>{author.adultClassName}</span>
                                            ) : (
                                                <span>
                                                    {author.originClassName} to <strong>{author.adultClassName}</strong>
                                                </span>
                                            )}
                                        </td>
                                        <td>
                                            {author.isVerified ? (
                                                <span className="badge rounded-pill text-bg-success d-inline-flex align-items-center gap-1">
                                                    <CheckCircle2 size={12} /> Reviewed
                                                </span>
                                            ) : (
                                                <span className="badge rounded-pill text-bg-body-tertiary border text-body d-inline-flex align-items-center gap-1">
                                                    <Sparkles size={12} /> {author.dataSource}
                                                </span>
                                            )}
                                        </td>
                                        <td className="text-end">
                                            <button
                                                type="button"
                                                className="btn btn-outline-primary btn-sm d-inline-flex align-items-center gap-1"
                                                onClick={() => onSelectAuthorForEdit(author)}
                                            >
                                                <Edit3 size={12} /> Suggest Edit
                                            </button>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            </div>
        </div>
    );
};