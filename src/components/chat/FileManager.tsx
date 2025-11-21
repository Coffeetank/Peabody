import { useState, useEffect } from 'react';
import { apiClient, FileInfo } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Upload, Trash2, FileText, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileManagerProps {
  open: boolean;
  onClose: () => void;
  onSelectFile: (fileId: string, filename: string) => void;
  selectedFiles?: string[];
}

export function FileManager({ open, onClose, onSelectFile, selectedFiles = [] }: FileManagerProps) {
  const [files, setFiles] = useState<FileInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const response = await apiClient.getFiles();
      setFiles(response.files);
    } catch (error) {
      console.error('Failed to load files:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadFiles();
    }
  }, [open]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      await apiClient.uploadFile(file);
      await loadFiles();
    } catch (error) {
      console.error('Failed to upload file:', error);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (fileId: string) => {
    try {
      await apiClient.deleteFile(fileId);
      setFiles((prev) => prev.filter((f) => f.file_id !== fileId));
    } catch (error) {
      console.error('Failed to delete file:', error);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl">
        <DialogHeader>
          <DialogTitle>File Manager</DialogTitle>
          <DialogDescription className="text-zinc-400">
            Upload and manage files for optimization analysis
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <input
              id="file-upload"
              type="file"
              className="hidden"
              onChange={handleFileUpload}
              accept=".txt,.csv,.json,.pdf,.xlsx,.xls,.md,.py"
            />
            <Button
              onClick={() => document.getElementById('file-upload')?.click()}
              disabled={uploading}
              className="bg-white text-black hover:bg-zinc-200"
            >
              {uploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload File
                </>
              )}
            </Button>
            <span className="text-sm text-zinc-400">
              Supported: txt, csv, json, pdf, xlsx, xls, md, py
            </span>
          </div>

          <ScrollArea className="h-[400px] rounded-lg border border-zinc-800 bg-black">
            {loading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
              </div>
            ) : files.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-zinc-500 p-8">
                <FileText className="h-12 w-12 mb-3 opacity-50" />
                <p>No files uploaded yet</p>
              </div>
            ) : (
              <div className="p-2 space-y-1">
                {files.map((file) => {
                  const isSelected = selectedFiles.includes(file.file_id);
                  return (
                    <div
                      key={file.file_id}
                      className={cn(
                        'flex items-center justify-between p-3 rounded-lg transition-colors cursor-pointer',
                        isSelected
                          ? 'bg-white/10 border border-white/20'
                          : 'hover:bg-zinc-900'
                      )}
                      onClick={() => onSelectFile(file.file_id, file.filename)}
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileText className="h-5 w-5 text-zinc-400 flex-shrink-0" />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-white truncate">
                            {file.filename}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {formatFileSize(file.size)} • {new Date(file.uploaded_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(file.file_id);
                        }}
                        className="text-zinc-400 hover:text-white hover:bg-zinc-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
