import { RefObject, useState } from 'react';
import { toPng } from 'html-to-image';

interface DownloadResultsButtonProps {
    targetRef: RefObject<HTMLElement | null>;
    filename?: string;
}

export function DownloadResultsButton({
    targetRef,
    filename = 'perspective-pulse-results.png',
}: DownloadResultsButtonProps) {
    const [isExporting, setIsExporting] = useState(false);

    const handleDownload = async () => {
        const rootEl = targetRef.current;
        if (!rootEl) return;

        // 1. Tag the target container so our temporary CSS targets only it and its children
        rootEl.setAttribute('data-pp-exporting', 'true');

        // 2. Reset any active scroll offsets so nothing starts shifted
        const scrollableChildren = Array.from(rootEl.querySelectorAll<HTMLElement>('*')).filter(
            (el) => el.scrollTop > 0 || el.scrollLeft > 0
        );
        const savedScrolls = scrollableChildren.map((el) => ({
            el,
            top: el.scrollTop,
            left: el.scrollLeft,
        }));
        scrollableChildren.forEach((el) => {
            el.scrollTop = 0;
            el.scrollLeft = 0;
        });

        // 3. Inject temporary CSS that forces full expansion and kills all scrollbars
        const styleTag = document.createElement('style');
        styleTag.id = 'pp-export-override';
        styleTag.textContent = `
      [data-pp-exporting="true"],
      [data-pp-exporting="true"] * {
        overflow: visible !important;
        overflow-x: visible !important;
        overflow-y: visible !important;
        max-height: none !important;
        max-width: none !important;
        scrollbar-width: none !important;
      }
      [data-pp-exporting="true"] {
        width: fit-content !important;
        height: auto !important;
      }
      [data-pp-exporting="true"]::-webkit-scrollbar,
      [data-pp-exporting="true"] *::-webkit-scrollbar {
        display: none !important;
        width: 0 !important;
        height: 0 !important;
      }
    `;
        document.head.appendChild(styleTag);

        try {
            setIsExporting(true);

            // Let the browser recalculate the unclipped dimensions
            await new Promise((resolve) =>
                requestAnimationFrame(() => requestAnimationFrame(resolve))
            );

            const bgColor = getComputedStyle(document.body).backgroundColor || '#212529';
            const exportWidth = Math.ceil(rootEl.scrollWidth);
            const exportHeight = Math.ceil(rootEl.scrollHeight);

            const dataUrl = await toPng(rootEl, {
                cacheBust: true,
                pixelRatio: 2,
                backgroundColor: bgColor,
                width: exportWidth,
                height: exportHeight,
                style: {
                    width: `${exportWidth}px`,
                    height: `${exportHeight}px`,
                    overflow: 'visible',
                },
                filter: (node) => {
                    if (node instanceof HTMLElement && node.dataset.exportIgnore === 'true') {
                        return false;
                    }
                    return true;
                },
            });

            const link = document.createElement('a');
            link.download = filename;
            link.href = dataUrl;
            link.click();
        } catch (err) {
            console.error('Failed to export results image:', err);
        } finally {
            // 4. Remove temporary CSS, attribute, and restore scroll positions
            styleTag.remove();
            rootEl.removeAttribute('data-pp-exporting');
            savedScrolls.forEach(({ el, top, left }) => {
                el.scrollTop = top;
                el.scrollLeft = left;
            });
            setIsExporting(false);
        }
    };

    return (
        <button
            type="button"
            className="btn btn-outline-primary d-inline-flex align-items-center gap-2"
            onClick={handleDownload}
            disabled={isExporting}
            data-export-ignore="true"
        >
            <svg width="16" height="16" fill="currentColor" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5" />
                <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708z" />
            </svg>
            <span>{isExporting ? 'Generating image...' : 'Download Results'}</span>
        </button>
    );
}
