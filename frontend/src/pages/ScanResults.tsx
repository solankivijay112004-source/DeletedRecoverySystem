import React, { useState, useMemo } from 'react';
import { Search, Filter, ShieldCheck, Eye, Download, ChevronRight, File, Image, Film, Music, FileArchive, HelpCircle } from 'lucide-react';

interface DeletedFile {
  filename: string;
  extension: string;
  original_path: string;
  deleted_date: string;
  file_size: number;
  recovery_probability: number;
  status: string;
  synthetic_content?: string;
  r_file_path?: string;
}

interface ScanResultsProps {
  results: DeletedFile[];
  caseId: string;
  destFolder: string;
  onStartRecovery: (selected: DeletedFile[]) => void;
}

const ScanResults: React.FC<ScanResultsProps> = ({ results, caseId, destFolder, onStartRecovery }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExt, setSelectedExt] = useState('all');
  const [selectedFiles, setSelectedFiles] = useState<DeletedFile[]>([]);
  const [previewFile, setPreviewFile] = useState<DeletedFile | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Derive unique file extensions from results for filtering
  const extensions = useMemo(() => {
    const set = new Set<string>();
    results.forEach(r => { if (r.extension) set.add(r.extension.toLowerCase()); });
    return ['all', ...Array.from(set)];
  }, [results]);

  // Filter and Search logic
  const filteredResults = useMemo(() => {
    return results.filter(r => {
      const matchSearch = r.filename.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          r.original_path.toLowerCase().includes(searchTerm.toLowerCase());
      const matchExt = selectedExt === 'all' || r.extension.toLowerCase() === selectedExt;
      return matchSearch && matchExt;
    });
  }, [results, searchTerm, selectedExt]);

  // Pagination slice
  const paginatedResults = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredResults.slice(start, start + itemsPerPage);
  }, [filteredResults, currentPage]);

  const totalPages = Math.ceil(filteredResults.length / itemsPerPage);

  const handleSelectFile = (file: DeletedFile) => {
    const isSelected = selectedFiles.some(f => f.filename === file.filename);
    if (isSelected) {
      setSelectedFiles(selectedFiles.filter(f => f.filename !== file.filename));
    } else {
      setSelectedFiles([...selectedFiles, file]);
    }
  };

  const handleSelectAll = () => {
    if (selectedFiles.length === filteredResults.length) {
      setSelectedFiles([]);
    } else {
      setSelectedFiles([...filteredResults]);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  const getFileIcon = (ext: string) => {
    const e = ext.toLowerCase();
    if (['jpg', 'jpeg', 'png', 'gif', 'bmp', 'webp'].includes(e)) return <Image size={15} className="text-blue-400" />;
    if (['mp4', 'mkv', 'avi', 'mov'].includes(e)) return <Film size={15} className="text-amber-400" />;
    if (['mp3', 'wav', 'aac', 'flac'].includes(e)) return <Music size={15} className="text-violet-400" />;
    if (['zip', 'rar', '7z', 'tar'].includes(e)) return <FileArchive size={15} className="text-pink-400" />;
    return <File size={15} className="text-gray-400" />;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Left 3 columns: Files Table List */}
      <div className="lg:col-span-3 space-y-5">
        
        {/* Search, filters, controls bar */}
        <div className="glass-card p-4 rounded-2xl border border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between shadow-md">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 text-gray-500" size={16} />
            <input
              type="text"
              placeholder="Search file name or path..."
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
              className="w-full bg-slate-900 border border-slate-800/80 rounded-xl pl-10 pr-4 py-2 text-xs focus:outline-none focus:border-blue-500 text-gray-300"
            />
          </div>

          <div className="flex gap-3 w-full md:w-auto">
            {/* Filter tags */}
            <div className="flex gap-2 overflow-x-auto max-w-[280px] md:max-w-none no-scrollbar">
              {extensions.map((ext, idx) => (
                <button
                  key={idx}
                  onClick={() => { setSelectedExt(ext); setCurrentPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase border transition-all ${
                    selectedExt === ext 
                      ? 'bg-blue-600/25 border-blue-500/50 text-blue-400' 
                      : 'bg-slate-900 border-slate-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {ext}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Evidence Table */}
        <div className="glass-card rounded-2xl border border-slate-800 shadow-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-gray-400 font-bold uppercase tracking-wider">
                  <th className="py-3.5 px-4 w-12 text-center">
                    <input
                      type="checkbox"
                      checked={filteredResults.length > 0 && selectedFiles.length === filteredResults.length}
                      onChange={handleSelectAll}
                      className="rounded bg-slate-900 border-slate-800 text-blue-600 focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3">Filename</th>
                  <th className="py-3.5 px-3">Original Path</th>
                  <th className="py-3.5 px-3">Deleted Date</th>
                  <th className="py-3.5 px-3">Size</th>
                  <th className="py-3.5 px-3 text-center">Probability</th>
                  <th className="py-3.5 px-4 text-right">Preview</th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500 font-medium italic">
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  paginatedResults.map((item, idx) => {
                    const isSelected = selectedFiles.some(f => f.filename === item.filename);
                    return (
                      <tr 
                        key={idx} 
                        className={`border-b border-slate-800/40 hover:bg-slate-800/10 cursor-pointer ${
                          isSelected ? 'bg-blue-600/5' : ''
                        }`}
                        onClick={() => handleSelectFile(item)}
                      >
                        <td className="py-3.5 px-4 text-center" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectFile(item)}
                            className="rounded bg-slate-900 border-slate-800 text-blue-600 focus:ring-0 cursor-pointer"
                          />
                        </td>
                        <td className="py-3.5 px-3 font-semibold text-gray-100 flex items-center gap-2">
                          {getFileIcon(item.extension)}
                          <span className="truncate max-w-[130px]">{item.filename}</span>
                        </td>
                        <td className="py-3.5 px-3 text-gray-400 font-mono text-[10px] max-w-[200px] truncate">
                          {item.original_path}
                        </td>
                        <td className="py-3.5 px-3 text-gray-400">{item.deleted_date || 'N/A'}</td>
                        <td className="py-3.5 px-3 text-gray-300">{formatSize(item.file_size)}</td>
                        <td className="py-3.5 px-3 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.recovery_probability > 80 
                              ? 'bg-emerald-500/10 text-emerald-400' 
                              : item.recovery_probability > 50 
                                ? 'bg-amber-500/10 text-amber-400' 
                                : 'bg-red-500/10 text-red-400'
                          }`}>
                            {item.recovery_probability}%
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setPreviewFile(item)}
                            className="p-1.5 text-gray-400 hover:text-blue-400 rounded-lg hover:bg-slate-800/60 transition-all"
                          >
                            <Eye size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table pagination footer */}
          {totalPages > 1 && (
            <div className="p-4 border-t border-slate-800 bg-slate-900/30 flex justify-between items-center text-xs text-gray-400 font-medium">
              <span>Showing Page {currentPage} of {totalPages}</span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(c => Math.max(1, c - 1))}
                  className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg hover:text-white disabled:opacity-40"
                >
                  Prev
                </button>
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(c => Math.min(totalPages, c + 1))}
                  className="px-3 py-1.5 bg-slate-900 border border-slate-800 rounded-lg hover:text-white disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Floating action recovery trigger */}
        {selectedFiles.length > 0 && (
          <div className="glass-panel p-4 rounded-2xl border border-blue-500/25 flex items-center justify-between shadow-glow shadow-blue-950/20">
            <div>
              <p className="text-xs font-bold text-gray-200">Evidence recovery queue loaded</p>
              <p className="text-[10px] text-gray-400 mt-0.5">
                Selected {selectedFiles.length} files &bull; Total Size: {formatSize(selectedFiles.reduce((acc, f) => acc + (f.file_size || 0), 0))}
              </p>
            </div>
            <button
              onClick={() => onStartRecovery(selectedFiles)}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-glow scale-[1.02] transition-all"
            >
              <Download size={14} /> Recover Selected Evidence
            </button>
          </div>
        )}
      </div>

      {/* Right Column: Previews Side panel */}
      <div className="glass-card p-6 rounded-2xl border border-slate-800 flex flex-col gap-5 justify-between shadow-lg h-[500px]">
        {previewFile ? (
          <div className="flex-1 flex flex-col gap-4 overflow-hidden">
            <div>
              <h3 className="font-bold text-sm text-white uppercase tracking-wider">Evidence Preview</h3>
              <p className="text-[10px] text-gray-400 truncate mt-0.5">{previewFile.filename}</p>
            </div>

            {/* Preview visual card based on file types */}
            <div className="flex-1 min-h-[180px] bg-slate-950/80 border border-slate-900 rounded-xl flex flex-col items-center justify-center p-4 overflow-y-auto">
              {['jpg', 'jpeg', 'png', 'gif'].includes(previewFile.extension.toLowerCase()) ? (
                <div className="w-full text-center space-y-2">
                  <div className="h-24 w-24 bg-blue-600/10 rounded-xl border border-blue-500/10 mx-auto flex items-center justify-center text-blue-400">
                    <Image size={35} />
                  </div>
                  <p className="text-[10px] text-gray-500 font-semibold italic">Images carved visually matching target pixel boundaries</p>
                </div>
              ) : previewFile.synthetic_content ? (
                <div className="w-full text-left space-y-2">
                  <p className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest pb-1 border-b border-slate-800">HEX STRING DECODED</p>
                  <p className="text-[11px] font-mono text-gray-400 leading-relaxed max-h-[140px] overflow-y-auto select-text">
                    {previewFile.synthetic_content}
                  </p>
                </div>
              ) : (
                <div className="w-full text-center space-y-2">
                  <div className="h-16 w-16 bg-slate-900 rounded-full mx-auto flex items-center justify-center text-gray-500">
                    <File size={24} />
                  </div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase">Binary File Header</p>
                  <p className="text-[9px] text-gray-500 select-all font-mono leading-none">
                    Magic: {previewFile.extension.toUpperCase()}<br/>
                    Sector: RAW_PART_0x0A2
                  </p>
                </div>
              )}
            </div>

            {/* Metrics */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>File Extension:</span>
                <span className="font-bold text-white uppercase">{previewFile.extension}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Likelihood:</span>
                <span className={`font-bold ${previewFile.recovery_probability > 80 ? 'text-emerald-400' : 'text-amber-400'}`}>
                  {previewFile.recovery_probability}%
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/40 text-gray-400">
                <span>Data Size:</span>
                <span className="font-bold text-white">{formatSize(previewFile.file_size)}</span>
              </div>
            </div>

            <button
              onClick={() => onStartRecovery([previewFile])}
              className="w-full py-2 bg-slate-800 border border-slate-700 hover:bg-slate-700/50 text-gray-300 font-bold text-xs uppercase tracking-wider rounded-xl transition-all"
            >
              Recover single file
            </button>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 gap-3">
            <HelpCircle size={40} className="text-slate-800/60 animate-bounce" />
            <div>
              <p className="text-xs font-semibold">No File Selected</p>
              <p className="text-[10px] text-gray-500 px-4 mt-0.5">Click the preview eye icon next to a file to examine file content properties.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ScanResults;
