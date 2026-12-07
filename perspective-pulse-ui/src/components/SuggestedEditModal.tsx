import { useEffect, useState } from 'react';
import { Lock, Send, X } from 'lucide-react';
import type {
    AuthorAuditItem,
    AuditLookups,
    SuggestedEditRequest,
} from '../types/audit';

interface SuggestEditModalProps {
    author: AuthorAuditItem | null;
    apiBaseUrl: string;
    onClose: () => void;
}

const formatBool = (val: boolean | null) => {
    if (val === true) return 'Yes';
    if (val === false) return 'No';
    return 'Unknown';
};

export const SuggestEditModal: React.FC<SuggestEditModalProps> = ({
    author,
    apiBaseUrl,
    onClose,
}) => {
    const [lookups, setLookups] = useState<AuditLookups>({
        religions: [],
        socioeconomicClasses: [],
    });
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Proposed values (blank/unchanged means send null)
    const [gender, setGender] = useState('');
    const [raceEthnicity, setRaceEthnicity] = useState('');
    const [nationalityOrRegion, setNationalityOrRegion] = useState('');
    const [birthYear, setBirthYear] = useState('');
    const [isAbleBodied, setIsAbleBodied] = useState('');
    const [isLGBT, setIsLGBT] = useState('');
    const [religionId, setReligionId] = useState('');
    const [originClassId, setOriginClassId] = useState('');
    const [adultClassId, setAdultClassId] = useState('');
    const [notes, setNotes] = useState('');

    useEffect(() => {
        if (!author) return;

        // Reset form whenever a new author is selected
        setGender('');
        setRaceEthnicity('');
        setNationalityOrRegion('');
        setBirthYear('');
        setIsAbleBodied('');
        setIsLGBT('');
        setReligionId('');
        setOriginClassId('');
        setAdultClassId('');
        setNotes('');
        setSubmitSuccess(null);
        setError(null);

        fetch(`${apiBaseUrl}/api/audit/lookups`)
            .then((res) => res.json())
            .then((data: AuditLookups) => setLookups(data))
            .catch((err) => console.error('Failed to load lookups:', err));
    }, [author, apiBaseUrl]);

    if (!author) return null;
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError(null);

        const payload: SuggestedEditRequest = {
            authorName: author.fullName,
            suggestedGender: gender.trim() || null,
            suggestedRaceEthnicity: raceEthnicity.trim() || null,
            suggestedNationalityOrRegion: nationalityOrRegion.trim() || null,
            suggestedBirthYear: birthYear ? Number(birthYear) : null,
            suggestedIsAbleBodied:
                isAbleBodied === '' ? null : isAbleBodied === 'true',
            suggestedIsLGBT: isLGBT === '' ? null : isLGBT === 'true',
            suggestedReligiousAffiliationId: religionId ? Number(religionId) : null,
            suggestedOriginClassId: originClassId ? Number(originClassId) : null,
            suggestedAdultClassId: adultClassId ? Number(adultClassId) : null,
            notes: notes.trim() || null,
        };

        try {
            const response = await fetch(`${apiBaseUrl}/api/audit/suggest-edit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });

            if (!response.ok) {
                const msg = await response.text();
                throw new Error(msg || 'Failed to submit edit');
            }

            const data = await response.json();
            setSubmitSuccess(data.message || 'Correction flag submitted for review.');
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Submission error');
        } finally {
            setIsSubmitting(false);
        }
    };
    return (
        <div className="modal d-block"  tabIndex={-1} style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}  >
            <div className="modal-dialog modal-lg modal-dialog-scrollable">
                <form onSubmit={handleSubmit} className="modal-content">
                    
                    <div className="modal-header">
                        <div>
                            <h5 className="modal-title mb-0">Suggest Metadata Correction</h5>
                            <small className="text-muted">
                                Author: <strong>{author.fullName}</strong> (Source: {author.dataSource})
                            </small>
                        </div>
                        <button type="button" className="btn-close" aria-label="Close" onClick={onClose} />
                    </div>

                    <div className="modal-body">
                        {submitSuccess ? (
                            <div className="text-center py-4 px-3">
                                <div
                                    className="d-inline-flex align-items-center justify-content-center rounded-circle bg-success-subtle text-success mb-3"
                                    style={{ width: '56px', height: '56px' }}>
                                    <Send size={26} />
                                </div>
                                <h5 className="fw-bold text-dark mb-2">Suggestion Submitted!</h5>
                                <p className="text-muted small mb-0">{submitSuccess}</p>
                            </div>
                        ) : (
                            <>
                                {error && <div className="alert alert-danger py-2 small">{error}</div>}
                                

                                <div className="row g-3 mb-2 pb-2 border-bottom fw-semibold small text-uppercase text-muted">
                                    <div className="col-md-5 d-flex align-items-center gap-1">
                                        <Lock size={13} /> Current Value (Locked)
                                    </div>
                                    <div className="col-md-7">Proposed Correction (Leave blank if accurate)</div>
                                </div>

                                {/* Gender */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Gender</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.gender || 'Unspecified'}
                                            disabled />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Gender</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm"
                                            placeholder="e.g., Female, Male, Non-binary"
                                            value={gender}
                                            onChange={(e) => setGender(e.target.value)} />
                                    </div>
                                </div>

                                {/* Race / Ethnicity */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Race / Ethnicity</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.raceEthnicity || 'Unspecified'}
                                            disabled  />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Race / Ethnicity</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm"
                                            placeholder="Enter corrected race or ethnicity"
                                            value={raceEthnicity}
                                            onChange={(e) => setRaceEthnicity(e.target.value)} />
                                    </div>
                                </div>

                                {/* Nationality / Region */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Nationality / Region</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.nationalityOrRegion || 'Unspecified'}
                                            disabled  />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Nationality / Region</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm"
                                            placeholder="Enter corrected country or region"
                                            value={nationalityOrRegion}
                                            onChange={(e) => setNationalityOrRegion(e.target.value)} />
                                    </div>
                                </div>

                                {/* Birth Year */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Birth Year</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.birthYear ?? 'Unknown'}
                                            disabled  />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Birth Year</label>
                                        <input
                                            type="number"
                                            className="form-control form-control-sm"
                                            placeholder="e.g., 1954"
                                            value={birthYear}
                                            onChange={(e) => setBirthYear(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* Religious Affiliation */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Religious Affiliation</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.religiousAffiliationName}
                                            disabled />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Religious Affiliation</label>
                                        <select
                                            className="form-select form-select-sm"
                                            value={religionId}
                                            onChange={(e) => setReligionId(e.target.value)} >
                                            <option value="">-- Keep current --</option>
                                            {lookups.religions.map((r) => (
                                                <option key={r.id} value={r.id}>
                                                    {r.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Origin Class */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Socioeconomic Class at Birth</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.originClassName}
                                            disabled  />
                                    </div>
                                    <div className="col-md-7">
                                            <label className="form-label small mb-1">New Socioeconomic Class at Birth</label>
                                        <select
                                            className="form-select form-select-sm"
                                            value={originClassId}
                                            onChange={(e) => setOriginClassId(e.target.value)}  >
                                            <option value="">-- Keep current --</option>
                                            {lookups.socioeconomicClasses.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Adult Class */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Adult Class</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={author.adultClassName}
                                            disabled  />
                                    </div>
                                    <div className="col-md-7">
                                        <label className="form-label small mb-1">New Adult Class</label>
                                        <select
                                            className="form-select form-select-sm"
                                            value={adultClassId}
                                            onChange={(e) => setAdultClassId(e.target.value)} >
                                            <option value="">-- Keep current --</option>
                                            {lookups.socioeconomicClasses.map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                {/* Able-Bodied and LGBTQ+ */}
                                <div className="row g-3 align-items-center mb-2">
                                    <div className="col-md-5">
                                        <label className="form-label small text-muted mb-1">Able-Bodied / LGBTQ+</label>
                                        <input
                                            type="text"
                                            className="form-control form-control-sm bg-light"
                                            value={`Able-Bodied: ${formatBool(author.isAbleBodied)} | LGBTQ+: ${formatBool(author.isLGBT)}`}
                                            disabled
                                        />
                                    </div>
                                    <div className="col-md-3">
                                        <label className="form-label small mb-1">Able-Bodied?</label>
                                        <select
                                            className="form-select form-select-sm"
                                            value={isAbleBodied}
                                            onChange={(e) => setIsAbleBodied(e.target.value)} >
                                            <option value="">-- Keep --</option>
                                            <option value="true">Yes</option>
                                            <option value="false">No</option>
                                        </select>
                                    </div>
                                    <div className="col-md-4">
                                        <label className="form-label small mb-1">LGBTQ+?</label>
                                        <select
                                            className="form-select form-select-sm"
                                            value={isLGBT}
                                            onChange={(e) => setIsLGBT(e.target.value)} >
                                            <option value="">-- Keep --</option>
                                            <option value="true">Yes</option>
                                            <option value="false">No</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Citation / Notes */}
                                <div className="mt-3">
                                    <label className="form-label small fw-semibold mb-1">
                                        Source / Citation Notes
                                    </label>
                                    <textarea
                                        className="form-control form-control-sm"
                                        rows={2}
                                        placeholder="Provide a link or explanation supporting this correction..."
                                        value={notes}
                                        onChange={(e) => setNotes(e.target.value)} />
                                            </div>
                                   
                              </>
                        )}
                    </div>

                    <div className="modal-footer">
                        {submitSuccess ? (
                            <button
                                type="button"
                                className="btn btn-success btn-sm px-4"
                                onClick={onClose}
                            >
                                Done
                            </button>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    className="btn btn-outline-secondary btn-sm d-inline-flex align-items-center gap-1"
                                    onClick={onClose}
                                >
                                    <X size={14} /> Close
                                </button>
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm d-inline-flex align-items-center gap-1"
                                    disabled={isSubmitting}
                                >
                                    <Send size={14} />
                                    {isSubmitting ? 'Submitting...' : 'Submit Suggestion'}
                                </button>
                            </>
                        )}
                    </div>
                    
                </form>
            </div>
        </div>
    );
};
