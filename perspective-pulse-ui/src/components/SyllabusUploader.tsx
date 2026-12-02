import { useState, useRef } from 'react';
import { UploadCloud, FileText, Sparkles, AlertCircle } from 'lucide-react';
import { createSampleSyllabusFile } from '../data/sampleSyllabus';
import '../styles/SyllabusUpload.css';
interface SyllabusUploaderProps {
    onFileSubmit: (file: File) => Promise<void>;
    isLoading: boolean;
}

export const SyllabusUploader: React.FC<SyllabusUploaderProps> = ({
    onFileSubmit,
    isLoading,
}) => {
    const [isDragging, setIsDragging] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const validateAndSubmit = async (file: File) => {
        setError(null);
        const validTypes = ['application/pdf', 'text/plain'];
        const isValidExtension = file.name.endsWith('.pdf') || file.name.endsWith('.txt');

        if (!validTypes.includes(file.type) && !isValidExtension) {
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

    return (
        <div className="syllabus-upload-container">
            {/* Drag & Drop Zone */}
            <div
                className={`dropzone ${isDragging ? 'is-dragging' : ''} ${isLoading ? 'is-loading' : ''}`}
                onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => !isLoading && fileInputRef.current?.click()} >
                <input ref={fileInputRef} type="file" accept=".pdf,.txt,application/pdf,text/plain" onChange={handleFileChange} className="hidden-file-input" disabled={isLoading}  />

                <UploadCloud size={40} className="upload-icon" />
                <h3 className="dropzone-title">
                    {isLoading ? 'Analyzing Syllabus Authors...' : 'Upload your course syllabus'}
                </h3>
                <p className="dropzone-subtitle">
                    Drag and drop a <strong>.PDF</strong> or <strong>.TXT</strong> file here, or click to browse
                </p>

                <div className="dropzone-hint">
                    <FileText size={14} /> Max file size: 10MB • Translators automatically excluded
                </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="error-banner">
                    <AlertCircle size={16} />
                    <span>{error}</span>
                </div>
            )}

            {/* One-Click Sample Syllabus Divider & Button */}
            <div className="sample-section">
                <span className="sample-prompt">
                    Don't have a syllabus handy?
                </span>
                <button className="sample-button" disabled={isLoading} type="button" onClick={handleSampleClick}>
                    <Sparkles size={16} className="sparkles-icon" />
                    {isLoading ? 'Loading...' : 'Try with Sample Philosophy Syllabus'}
                </button>
            </div>
        </div>
    );
};
