import { useEffect, useRef, useState } from 'react';
import { Download, X } from 'lucide-react';
import { useDownloadQuotationMutation, useGetQuotationExportPreviewQuery } from '../../../api/quotations';

function fontStyle(font) {
  return {
    fontSize: font.size ? `${font.size}pt` : undefined,
    fontWeight: font.bold ? 700 : undefined,
    fontStyle: font.italic ? 'italic' : undefined,
    color: font.color,
  };
}

function QuotationSheet({ preview, deliverables }) {
  const widths = preview.widths.map((width) => Math.round(width * 7 + 5));

  return (
    <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-gray-200 bg-gray-100 p-3 sm:p-5">
      <table
        aria-label="Bản xem trước báo giá"
        className="table-fixed border-collapse bg-white text-xs text-[#003b4a]"
        style={{ width: widths.reduce((a, b) => a + b, 0), fontFamily: 'Montserrat, Arial, sans-serif' }}
      >
        <colgroup>
          {widths.map((width, index) => <col key={index} style={{ width }} />)}
        </colgroup>
        <tbody>
          {preview.rows.map((row, index) => (
            <tr key={index} style={{ height: `${row.height}pt` }}>
              {row.cells.map((cell) => (
                <td
                  key={cell.address}
                  rowSpan={cell.rowSpan}
                  colSpan={cell.colSpan}
                  className="px-1.5 whitespace-pre-wrap [overflow-wrap:anywhere]"
                  style={{
                    ...fontStyle(cell.font),
                    backgroundColor: cell.background,
                    textAlign: cell.horizontal === 'centerContinuous' ? 'center' : cell.horizontal,
                    verticalAlign: cell.vertical === 'middle' ? 'middle' : cell.vertical || 'middle',
                    paddingLeft: cell.indent ? `${cell.indent * 12 + 6}px` : undefined,
                  }}
                >
                  {cell.image && (
                    <img src={cell.image.src} alt="" width={cell.image.width} height={cell.image.height} className="mx-auto block h-auto max-w-full" />
                  )}
                  {cell.address === 'D10' ? deliverables : (
                    cell.richText?.map((run, runIndex) => <span key={runIndex} style={fontStyle(run.font)}>{run.text}</span>) ?? cell.text
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function QuotationExportModal({ quotationId, onClose }) {
  const dialogRef = useRef(null);
  const downloadPending = useRef(false);
  const [deliverables, setDeliverables] = useState('');
  const [format, setFormat] = useState('xlsx');
  const formatLabel = format === 'pdf' ? 'PDF' : 'Excel';
  const [downloadError, setDownloadError] = useState('');
  const { currentData: preview, error, refetch } = useGetQuotationExportPreviewQuery(quotationId, {
    refetchOnMountOrArgChange: true,
  });
  const [download, { isLoading: isDownloading }] = useDownloadQuotationMutation();

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const handleDownload = async () => {
    if (downloadPending.current) return;
    downloadPending.current = true;
    setDownloadError('');

    let url;
    try {
      const file = await download({ id: quotationId, deliverables, format }).unwrap();
      url = file.url;
      const link = document.createElement('a');
      link.href = url;
      link.download = file.fileName || preview?.fileName.replace(/\.xlsx$/, `.${format}`) || `bao-gia-${quotationId}.${format}`;
      document.body.appendChild(link);
      try {
        link.click();
      } finally {
        link.remove();
      }
    } catch (requestError) {
      setDownloadError(requestError?.data?.message || `Không thể tải báo giá dạng ${formatLabel}. Vui lòng thử lại.`);
    } finally {
      downloadPending.current = false;
      if (url) window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="quotation-export-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!downloadPending.current) onClose();
      }}
      className="m-auto h-[92dvh] max-h-none w-[min(94vw,1600px)] max-w-none overflow-hidden rounded-2xl bg-white p-0 shadow-2xl backdrop:bg-black/60"
    >
      <div className="flex h-full min-h-0 flex-col gap-4 p-4 sm:p-6">
        <header className="flex items-center justify-between gap-4">
          <h3 id="quotation-export-title" className="text-lg font-semibold text-gray-900">Xem trước báo giá</h3>
          <button type="button" aria-label="Đóng xem trước" onClick={onClose} disabled={isDownloading} className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50">
            <X className="h-5 w-5" />
          </button>
        </header>

        <div>
          <label htmlFor="quotation-deliverables" className="mb-1 block text-sm font-semibold text-gray-700">DELIVERABBLES</label>
          <textarea
            id="quotation-deliverables"
            rows={2}
            maxLength={32767}
            value={deliverables}
            disabled={isDownloading}
            onChange={(event) => setDeliverables(event.target.value)}
            className="block max-h-28 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
          />
        </div>

        {error ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-sm">
            <p role="alert" className="text-red-700">{error?.data?.message || 'Không thể tải bản xem trước báo giá.'}</p>
            <button type="button" onClick={refetch} className="rounded-lg border border-gray-300 px-4 py-2 font-medium text-gray-700 hover:bg-gray-50">Thử lại</button>
          </div>
        ) : preview ? (
          <QuotationSheet preview={preview} deliverables={deliverables} />
        ) : (
          <div role="status" className="grid flex-1 place-items-center text-sm text-gray-600">Đang tải bản xem trước…</div>
        )}

        <footer className="flex flex-wrap items-center justify-end gap-3">
          {downloadError && <p role="alert" className="mr-auto text-sm text-red-700">{downloadError}</p>}
          <button type="button" onClick={onClose} disabled={isDownloading} className="rounded-lg px-4 py-2 font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50">Đóng</button>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            Định dạng
            <select
              value={format}
              onChange={(event) => { setFormat(event.target.value); setDownloadError(''); }}
              disabled={isDownloading}
              className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
            >
              <option value="xlsx">Excel (.xlsx)</option>
              <option value="pdf">PDF (.pdf)</option>
            </select>
          </label>
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {isDownloading ? `Đang xuất ${formatLabel}…` : `Tải ${formatLabel}`}
          </button>
        </footer>
      </div>
    </dialog>
  );
}
