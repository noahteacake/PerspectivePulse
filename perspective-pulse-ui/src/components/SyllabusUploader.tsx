import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { createSampleSyllabusFile } from '../data/sampleSyllabus';

interface SyllabusUploaderProps {
    onFileSubmit: (file: File) => Promise<void>;
    isLoading: boolean;
}

const LOADING_STEPS = [
    'Extracting and scrubbing syllabus text...',
    'Identifying primary authors (excluding translators)...',
    'Checking SQL Server cache for existing records...',
    'Enriching uncached authors via Gemini AI (this may take 15–30s for new syllabi)...',
];

export const SyllabusUploader: React.FC<SyllabusUploaderProps> = ({
    onFileSubmit,
    isLoading,
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [stepIndex, setStepIndex] = useState(0);
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [openFaq, setOpenFaq] = useState<number | null>(null);

    const toggleFaq = (index: number) => {
        setOpenFaq((prev) => (prev === index ? null : index));
    };

    useEffect(() => {
        if (!isLoading) {
            setStepIndex(0);
            return;
        }

        const interval = setInterval(() => {
            setStepIndex((prev) => (prev < LOADING_STEPS.length - 1 ? prev + 1 : prev));
        }, 3500);

        return () => clearInterval(interval);
    }, [isLoading]);

    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    const validateAndSubmit = async (file: File) => {
        setError(null);

        if (file.size > MAX_FILE_SIZE) {
            setError('The file must be 10 MB or smaller.');
            return;
        }

        const extension = file.name.toLowerCase().split('.').pop();

        if (extension !== 'pdf' && extension !== 'txt') {
            setError('Please upload a valid .pdf or .txt syllabus file.');
            return;
        }

        await onFileSubmit(file);
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDragging(false);
        if (isLoading) return;

        const files = e.dataTransfer.files;
        if (files && files.length > 0) {
            validateAndSubmit(files[0]);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            validateAndSubmit(e.target.files[0]);
        }
    };

    const handleSampleClick = () => {
        if (isLoading) return;
        const sampleFile = createSampleSyllabusFile();
        validateAndSubmit(sampleFile);
    };

    const dropzoneClasses = [
        'border border-2 border-dashed rounded-4 p-5 text-center transition',
        isDragging
            ? 'border-primary bg-primary-subtle'
            : 'border-secondary-subtle bg-body-tertiary',
        isLoading ? 'border-primary primary-subtle' : 'cursor-pointer',
    ].join(' ');

    return (
        <div className="mx-auto" style={{ maxWidth: '600px' }}>
            <div
                className={dropzoneClasses}
                onDragOver={(e) => {
                    e.preventDefault();
                    if (!isLoading) setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isLoading && fileInputRef.current?.click()}
            >
                <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.txt,application/pdf,text/plain"
                    onChange={handleFileChange}
                    className="d-none"
                    disabled={isLoading}
                />

                {isLoading ? (
                    <div className="py-3">
                        <div
                            className="spinner-border text-primary mb-3"
                            role="status"
                            style={{ width: '2.5rem', height: '2.5rem' }}
                        >
                            <span className="visually-hidden">Analyzing...</span>
                        </div>
                        <h3 className="h5 fw-semibold text-body mb-2">
                            Analyzing Syllabus Authors...
                        </h3>
                        <p className="text-primary small fw-medium mb-1">
                            {LOADING_STEPS[stepIndex]}
                        </p>
                        <p className="text-muted small mb-0">
                            First-time AI lookups are cached automatically for instant future reviews.
                        </p>
                    </div>
                ) : (
                    <>
                        <UploadCloud size={40} className="text-primary mb-3" />
                        <h3 className="h5 fw-semibold text-body mb-2">
                            Upload your course syllabus
                        </h3>
                        <p className="text-muted small mb-3">
                            Drag and drop a <strong>.PDF</strong> or <strong>.TXT</strong> file here, or click to browse
                        </p>
                        <div className="d-inline-flex align-items-center gap-1 text-secondary small">
                            <FileText size={14} /> Max file size: 10MB • Translators automatically excluded
                        </div>
                    </>
                )}
            </div>

            {error && (
                <div className="alert alert-danger d-flex align-items-center gap-2 py-2 px-3 mt-3 small">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                </div>
            )}

            {!isLoading && (
                <div className="text-center mt-4">
                    <span className="d-block text-muted small mb-2">
                        Don't have a syllabus handy?
                    </span>
                    <button
                        type="button"
                        className="btn btn-outline-secondary bg-body-secondary text-body d-inline-flex align-items-center gap-2 shadow-sm"
                        onClick={handleSampleClick}
                    >
                        <Sparkles size={16} className="text-primary" />
                        Try with a sample philosophy syllabus
                    </button>
                </div>
            )}
            {!isLoading && (
                <div className="mt-5 mb-5 pt-4 pb-3 border-top text-start">
                    <h2 className="h5 fw-semibold text-body mb-3">
                        Frequently Asked Questions
                    </h2>

                    <div className="accordion accordion-flush shadow-sm rounded border bg-body-secondary" id="syllabusFaqAccordion">

                        {/* Question 1 */}
                        <div className="accordion-item">
                            <h3 className="accordion-header">
                                <button
                                    className={`accordion-button fw-medium text-body ${openFaq === 1 ? '' : 'collapsed'}`}
                                    type="button"
                                    onClick={() => toggleFaq(1)}
                                    aria-expanded={openFaq === 1}
                                >
                                    Do you keep my syllabus when I upload it?
                                </button>
                            </h3>
                            <div className={`accordion-collapse collapse ${openFaq === 1 ? 'show' : ''}`}>
                                <div className="accordion-body text-secondary small">
                                    No. We never store a copy of your document, nor do we link uploaded files to you. The only data retained is the list of referenced authors, which is cached anonymously to improve processing speeds for future users.
                                </div>
                            </div>
                        </div>

                        {/* Question 2 */}
                        <div className="accordion-item">
                            <h3 className="accordion-header">
                                <button
                                    className={`accordion-button fw-medium text-body ${openFaq === 2 ? '' : 'collapsed'}`}
                                    type="button"
                                    onClick={() => toggleFaq(2)}
                                    aria-expanded={openFaq === 2}
                                >
                                    Why should I review my curriculum?
                                </button>
                            </h3>
                            <div className={`accordion-collapse collapse ${openFaq === 2 ? 'show' : ''}`}>
                                <div className="accordion-body text-secondary small">
                                    <p className="mb-2">
                                        The{" "}
                                        <a
                                            href="https://corestandards.org"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary text-decoration-underline"
                                        >
                                            Common Core State Standards
                                        </a>
                                        —adopted by 46 states and U.S. territories—list K–12 &ldquo;exemplar texts&rdquo; that heavily skew toward a narrow demographic:
                                    </p>
                                    <ul className="mb-2 ps-3">
                                        <li className="mb-1">
                                            <strong>Kindergarten (16 authors):</strong> 93.8% white; 100% able-bodied; 100% middle-class adults; only 1 LGBTQ+ author (6.3%).
                                        </li>
                                        <li className="mb-1">
                                            <strong>1st Grade (22 authors):</strong> 90.9% white; 100% middle- or upper-class adults; 90.9% non-LGBTQ+.
                                        </li>
                                        <li className="mb-1">
                                            <strong>2nd &amp; 3rd Grade (19 authors):</strong> 94.7% white; 100% middle-class adults; zero LGBTQ+ authors; only 1 disabled author (5.3%).
                                        </li>
                                        <li className="mb-1">
                                            <strong>4th &amp; 5th Grade (15 authors):</strong> 93.3% white (only 1 Asian author); 100% middle- or upper-class adults; zero openly LGBTQ+ authors; only 1 disabled author (6.7%).
                                        </li>
                                        <li className="mb-1">
                                            <strong>6th–8th Grade (11 authors):</strong> 63.6% white; zero disabled authors; zero LGBTQ+ authors; 100% middle- or upper-class adults.
                                        </li>
                                        <li className="mb-1">
                                            <strong>9th–10th Grade (13 authors):</strong> 100% male perspectives; 92.3% white (only 1 Black author); zero LGBTQ+ authors; only 1 disabled author (7.7%).
                                        </li>
                                        <li className="mb-1">
                                            <strong>11th–12th Grade / CCR (14 authors):</strong> 64.3% male; 64.3% white; 78.6% able-bodied; 78.6% non-LGBTQ+.
                                        </li>
                                    </ul>
                                    <p className="mb-0 fst-italic text-muted">
                                        Note: This analysis covers the exemplar text tables in the main Common Core document; the separate 183-page Appendix B was excluded as it is not linked within the official standards.
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Question 3 */}
                        <div className="accordion-item">
                            <h3 className="accordion-header">
                                <button
                                    className={`accordion-button fw-medium text-body ${openFaq === 3 ? '' : 'collapsed'}`}
                                    type="button"
                                    onClick={() => toggleFaq(3)}
                                    aria-expanded={openFaq === 3}
                                >
                                    What do I do with my results?
                                </button>
                            </h3>
                            <div className={`accordion-collapse collapse ${openFaq === 3 ? 'show' : ''}`}>
                                <div className="accordion-body text-secondary small">
                                    <p className="mb-2">
                                        Use your breakdown to identify missing voices and intentionally diversify your reading list. You can find vetted, inclusive alternatives through these resources:
                                    </p>
                                    <ul className="mb-0 ps-3">
                                        <li className="mb-1">
                                            <a
                                                href="https://diversebooks.org"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="fw-semibold text-primary"
                                            >
                                                We Need Diverse Books (WNDB)
                                            </a>
                                            : Curated booklists and databases categorized by grade level and marginalized identities.
                                        </li>
                                        <li className="mb-1">
                                            <a
                                                href="https://learningforjustice.org"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="fw-semibold text-primary"
                                            >
                                                Learning for Justice
                                            </a>
                                            : A searchable library of diverse, grade-leveled texts and paired curriculum guides.
                                        </li>
                                        <li className="mb-1">
                                            <a
                                                href="https://disabilityinkidlit.com"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="fw-semibold text-primary"
                                            >
                                                Disability in Kidlit
                                            </a>
                                            : Reviews and recommendations for middle-grade and young adult books featuring authentic disabled representation, written by disabled reviewers.
                                        </li>
                                        <li className="mb-1">
                                            <a
                                                href="https://theconsciouskid.org"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="fw-semibold text-primary"
                                            >
                                                The Conscious Kid
                                            </a>
                                            : Anti-bias children&apos;s book recommendations and educational resources for K–5 classrooms.
                                        </li>
                                        <li>
                                            <a
                                                href="https://ala.org"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="fw-semibold text-primary"
                                            >
                                                Rainbow Book List (ALA)
                                            </a>
                                            : An annual bibliography from the American Library Association highlighting quality LGBTQ+ literature for children and teens.
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            )}
        </div>
    );
};
