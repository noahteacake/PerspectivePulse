import { useState } from 'react';
import { SyllabusUploader } from './components/SyllabusUploader';
import { AuditDashboard } from './components/AuditDashboard';
import { SuggestEditModal } from './components/SuggestedEditModal';
import type { AuditResponse, AuthorAuditItem } from './types/audit';

const API_BASE_URL = 'http://localhost:5184';

export function App() {
    const [isLoading, setIsLoading] = useState(false);
    const [auditResult, setAuditResult] = useState<AuditResponse | null>(null);
    const [editingAuthor, setEditingAuthor] = useState<AuthorAuditItem | null>(null);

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
        <div className="app-container">
            <header className="app-header">
                <h1 className="app-title">
                    PerspectivePulse
                </h1>
                <p className="app-subtitle">
                    Demographic & ideological representation audit for academic syllabi
                </p>
            </header>

            {!auditResult ? (
                <SyllabusUploader onFileSubmit={handleFileSubmit} isLoading={isLoading} />
            ) : (
                <AuditDashboard  result={auditResult} onReset={() => setAuditResult(null)} onSelectAuthorForEdit={(author) => setEditingAuthor(author)} />
            )}
            <SuggestEditModal  author={editingAuthor} apiBaseUrl={API_BASE_URL} onClose={() => setEditingAuthor(null)} />

            {editingAuthor && (
                <div className="edit-selection-banner">
                    Selected to edit: <strong>{editingAuthor.fullName}</strong> (Next: wire SuggestEditModal!)
                </div>
            )}
        </div>
    );
}

export default App;
