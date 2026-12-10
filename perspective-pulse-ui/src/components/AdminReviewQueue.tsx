import React, { useEffect, useState } from 'react';
import { Check, X, ShieldCheck, RefreshCw } from 'lucide-react';
import type { AuditLookups } from '../types/audit';

interface PendingEdit {
    editId: number;
    authorName: string;
    suggestedGender: string | null;
    suggestedRaceEthnicity: string | null;
    suggestedNationalityOrRegion: string | null;
    suggestedBirthYear: number | null;
    suggestedIsAbleBodied: boolean | number | null;
    suggestedIsLGBT: boolean | number | null;
    suggestedReligiousAffiliationId: number | null;
    suggestedOriginClassId: number | null;
    suggestedAdultClassId: number | null;
    notes: string | null;
    submittedAt: string;
}

interface AdminReviewQueueProps {
    apiBaseUrl: string;
}

const formatBoolLabel = (val: boolean | number | null | undefined): string => {
    if (val === true || val === 1) return 'true';
    if (val === false || val === 0) return 'false';
    return 'Unknown';
};

export const AdminReviewQueue: React.FC<AdminReviewQueueProps> = ({ apiBaseUrl }) => {
    const [edits, setEdits] = useState<PendingEdit[]>([]);
    const [lookups, setLookups] = useState<AuditLookups>({
        religions: [],
        socioeconomicClasses: [],
    });
    const [isLoading, setIsLoading] = useState(true);
    const [processingId, setProcessingId] = useState<number | null>(null);

    const getReligionName = (id: number) =>
        lookups.religions.find((r) => r.id === id)?.name ?? `#${id}`;

    const getClassName = (id: number) =>
        lookups.socioeconomicClasses.find((c) => c.id === id)?.name ?? `#${id}`;

    const loadEdits = async () => {
        setIsLoading(true);
        try {
            const [editsRes, lookupsRes] = await Promise.all([
                fetch(`${apiBaseUrl}/api/audit/suggested-edits`),
                fetch(`${apiBaseUrl}/api/audit/lookups`),
            ]);

            if (editsRes.ok) {
                const data: PendingEdit[] = await editsRes.json();
                setEdits(data);
            } else {
                console.error('suggested-edits error:', editsRes.status, await editsRes.text());
            }

            if (lookupsRes.ok) {
                const lookupData: AuditLookups = await lookupsRes.json();
                setLookups(lookupData);
            }
        } catch (err) {
            console.error('Failed to load suggested edits:', err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadEdits();
    }, [apiBaseUrl]);

    const handleReview = async (editId: number, approve: boolean) => {
        setProcessingId(editId);
        try {
            const res = await fetch(
                `${apiBaseUrl}/api/audit/suggested-edits/${editId}/review?approve=${approve}`,
                { method: 'POST' }
            );
            if (res.ok) {
                setEdits((prev) => prev.filter((e) => e.editId !== editId));
            }
        } catch (err) {
            console.error('Review failed:', err);
        } finally {
            setProcessingId(null);
        }
    };

    return (
        <div style={{ maxWidth: '950px', margin: '0 auto' }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                    <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
                        <ShieldCheck size={20} className="text-primary" />
                        Metadata Moderation Queue
                    </h2>
                    <p className="text-muted small mb-0">
                        Approve community corrections to update author profiles and mark them as Approved.
                    </p>
                </div>
                <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                    onClick={loadEdits}
                    disabled={isLoading}
                >
                    <RefreshCw size={14} /> Refresh
                </button>
            </div>

            {isLoading ? (
                <div className="text-center py-5 text-muted">Loading pending suggestions...</div>
            ) : edits.length === 0 ? (
                <div className="card border-0 shadow-sm text-center py-5">
                    <p className="text-muted mb-0">No pending metadata corrections to review.</p>
                </div>
            ) : (
                <div className="d-flex flex-column gap-3 mb-5">
                    {edits.map((edit) => (
                        <div key={edit.editId} className="card border shadow-sm">
                            <div className="card-body">
                                <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                                    <div>
                                        <h3 className="h6 fw-bold mb-0">{edit.authorName}</h3>
                                        <small className="text-muted">
                                            Submitted {new Date(edit.submittedAt).toLocaleDateString()}
                                        </small>
                                    </div>
                                    <div className="d-flex gap-2">
                                        <button
                                            type="button"
                                            className="btn btn-outline-danger btn-sm d-inline-flex align-items-center gap-1"
                                            disabled={processingId === edit.editId}
                                            onClick={() => handleReview(edit.editId, false)}
                                        >
                                            <X size={14} /> Reject
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-success btn-sm d-inline-flex align-items-center gap-1"
                                            disabled={processingId === edit.editId}
                                            onClick={() => handleReview(edit.editId, true)}
                                        >
                                            <Check size={14} /> Approve
                                        </button>
                                    </div>
                                </div>

                                {/* Proposed Field Badges */}
                                <div className="d-flex flex-wrap gap-2 my-2">
                                    {edit.suggestedGender && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Gender: <strong>{edit.suggestedGender}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedRaceEthnicity && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Race/Ethnicity: <strong>{edit.suggestedRaceEthnicity}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedNationalityOrRegion && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Region: <strong>{edit.suggestedNationalityOrRegion}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedBirthYear && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Birth Year: <strong>{edit.suggestedBirthYear}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedIsAbleBodied !== null && edit.suggestedIsAbleBodied !== undefined && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Able-Bodied: <strong>{formatBoolLabel(edit.suggestedIsAbleBodied)}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedIsLGBT !== null && edit.suggestedIsLGBT !== undefined && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            LGBTQ+: <strong>{formatBoolLabel(edit.suggestedIsLGBT)}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedReligiousAffiliationId && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Religion: <strong>{getReligionName(edit.suggestedReligiousAffiliationId)}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedOriginClassId && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Birth Class: <strong>{getClassName(edit.suggestedOriginClassId)}</strong>
                                        </span>
                                    )}
                                    {edit.suggestedAdultClassId && (
                                        <span className="badge text-bg-body-tertiary border text-body">
                                            Adult Class: <strong>{getClassName(edit.suggestedAdultClassId)}</strong>
                                        </span>
                                    )}
                                </div>

                                {edit.notes && (
                                    <div className="bg-body-tertiary rounded p-2 small text-secondary mt-2">
                                        <strong>Notes / Citation:</strong> {edit.notes}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
