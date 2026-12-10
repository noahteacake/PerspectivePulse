import { useState } from 'react';
import { SyllabusUploader } from './components/SyllabusUploader';
import { AuditDashboard } from './components/AuditDashboard';
import { SuggestEditModal } from './components/SuggestedEditModal';
import { AdminReviewQueue } from './components/AdminReviewQueue';
import type { AuditResponse, AuthorAuditItem } from './types/audit';
import { ThemeDropdown } from './components/ThemeDropdown';

const API_BASE_URL = 'http://localhost:5184';

export function App() {
    const [isLoading, setIsLoading] = useState(false);
    const [auditResult, setAuditResult] = useState<AuditResponse | null>(null);
    const [editingAuthor, setEditingAuthor] = useState<AuthorAuditItem | null>(null);
    const [activeTab, setActiveTab] = useState<'audit' | 'review'>('audit');

    const handleFileSubmit = async (file: File) => {
        setIsLoading(true);
        try {
            const formData = new FormData();
            formData.append('file', file);

            const response = await fetch(`${API_BASE_URL}/api/audit/analyze`, {
                method: 'POST',
                body: formData,
            });
            const text = await response.text();

            if (!response.ok) {
                throw new Error(`Audit failed (${response.status})`);
            }

            if (!text) {
                throw new Error('200 OK (Empty response body)');
            }

            const data: AuditResponse = JSON.parse(text);
            setAuditResult(data);
        } catch (err) {
            console.error(err);
            alert('Failed to analyze syllabus. Check that the ASP.NET Core API is running.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="app-container mb-5">
            <div className="d-flex justify-content-end align-items-center pt-3">
                <ThemeDropdown />
            </div>
            <header className="app-header mt-5">
                <h1 className="app-title">
                    Perspective Pulse
                </h1>
                <p className="app-subtitle">
                    Demographic & ideological representation review for academic syllabi
                </p>
                <div className="btn-group btn-group-sm mt-2 mb-1" role="group">
                    <button
                        type="button"
                        className={`btn ${activeTab === 'audit' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setActiveTab('audit')}>
                        Syllabus Review
                    </button>
                    <button
                        type="button"
                        className={`btn ${activeTab === 'review' ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => setActiveTab('review')} >
                        Author Review Queue
                    </button>
                </div>
            </header>
            {activeTab === 'review' ? (
                <AdminReviewQueue apiBaseUrl={API_BASE_URL} />
            ) : !auditResult ? (
                <SyllabusUploader onFileSubmit={handleFileSubmit} isLoading={isLoading} />
            ) : (
                <AuditDashboard
                    result={auditResult}
                            onReset={() => setAuditResult(null)}
                            apiBaseUrl={API_BASE_URL}
                    onSelectAuthorForEdit={(author) => setEditingAuthor(author)}
                        />
            )}
            <SuggestEditModal
                author={editingAuthor}
                apiBaseUrl={API_BASE_URL}
                onClose={() => setEditingAuthor(null)}
            />
        </div>
    );
}

export default App;
