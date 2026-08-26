'use client';

import React, { useState, useMemo, useRef } from 'react';
import { useStore } from '@/lib/store';
import { Folder, DocumentFile } from '@/types';
import { 
  Folder as FolderIcon, 
  FolderPlus, 
  UploadCloud, 
  FileText, 
  FileCode, 
  FileSpreadsheet, 
  FileImage, 
  FileArchive, 
  File as FileGeneric, 
  Download, 
  Trash2, 
  Search, 
  ChevronRight, 
  Home, 
  Eye, 
  Tag, 
  Grid, 
  List, 
  Clock, 
  User as UserIcon,
  X,
  ExternalLink,
  Layers
} from 'lucide-react';

interface DocumentExplorerProps {
  projectId?: string | null; // If provided, locks view to this project
  title?: string;
}

export function DocumentExplorer({ projectId, title }: DocumentExplorerProps) {
  const { 
    folders, 
    documents, 
    projects, 
    projectsMap, 
    usersMap, 
    currentUser, 
    createFolder, 
    deleteFolder, 
    uploadDocument, 
    deleteDocument 
  } = useStore();

  // Current folder navigation state
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProjectFilter, setSelectedProjectFilter] = useState<string>(projectId || 'all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Modals
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTags, setUploadTags] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadProjectId, setUploadProjectId] = useState<string>(projectId || '');

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<DocumentFile | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Active Project ID for scope
  const activeProjectId = projectId || (selectedProjectFilter === 'all' ? null : selectedProjectFilter);

  // Filter folders matching scope
  const scopedFolders = useMemo(() => {
    return folders.filter(f => {
      if (projectId) return f.projectId === projectId;
      if (selectedProjectFilter !== 'all') return f.projectId === selectedProjectFilter;
      return true;
    });
  }, [folders, projectId, selectedProjectFilter]);

  // Current subfolders in this folder
  const currentSubFolders = useMemo(() => {
    if (searchQuery.trim()) {
      return scopedFolders.filter(f => 
        f.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    return scopedFolders.filter(f => f.parentId === currentFolderId);
  }, [scopedFolders, currentFolderId, searchQuery]);

  // Filter documents matching scope
  const scopedDocuments = useMemo(() => {
    return documents.filter(d => {
      if (projectId) return d.projectId === projectId;
      if (selectedProjectFilter !== 'all') return d.projectId === selectedProjectFilter;
      return true;
    });
  }, [documents, projectId, selectedProjectFilter]);

  // Current documents in this folder
  const currentDocs = useMemo(() => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return scopedDocuments.filter(d => 
        d.name.toLowerCase().includes(q) ||
        d.description?.toLowerCase().includes(q) ||
        d.tags?.some(t => t.toLowerCase().includes(q))
      );
    }
    return scopedDocuments.filter(d => d.folderId === currentFolderId);
  }, [scopedDocuments, currentFolderId, searchQuery]);

  // Breadcrumbs path
  const breadcrumbs = useMemo(() => {
    const crumbs: { id: string | null; name: string }[] = [{ id: null, name: 'Root' }];
    let curr = folders.find(f => f.id === currentFolderId);
    const chain: { id: string; name: string }[] = [];
    while (curr) {
      chain.unshift({ id: curr.id, name: curr.name });
      curr = folders.find(f => f.id === curr?.parentId);
    }
    return [...crumbs, ...chain];
  }, [folders, currentFolderId]);

  // Helper to format file size
  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  // Helper for file icon
  const getFileIcon = (mimeType: string, name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <FileText className="w-6 h-6 text-rose-500 flex-shrink-0" />;
    }
    if (mimeType.includes('sheet') || ext === 'xlsx' || ext === 'csv' || ext === 'tsv') {
      return <FileSpreadsheet className="w-6 h-6 text-emerald-500 flex-shrink-0" />;
    }
    if (mimeType.includes('image') || ext === 'png' || ext === 'jpg' || ext === 'jpeg' || ext === 'svg') {
      return <FileImage className="w-6 h-6 text-blue-500 flex-shrink-0" />;
    }
    if (ext === 'py' || ext === 'ts' || ext === 'tsx' || ext === 'v' || ext === 'cpp' || ext === 'h' || ext === 'json') {
      return <FileCode className="w-6 h-6 text-amber-500 flex-shrink-0" />;
    }
    if (ext === 'zip' || ext === 'tar' || ext === 'gz' || ext === 'step') {
      return <FileArchive className="w-6 h-6 text-purple-500 flex-shrink-0" />;
    }
    return <FileGeneric className="w-6 h-6 text-zinc-400 flex-shrink-0" />;
  };

  // Handle Folder Submit
  const handleCreateFolder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    createFolder({
      name: newFolderName.trim(),
      projectId: activeProjectId || null,
      parentId: currentFolderId,
    });

    setNewFolderName('');
    setShowFolderModal(false);
  };

  // Handle File Upload Submit
  const handleFileUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const parsedTags = uploadTags
        .split(',')
        .map(t => t.trim().replace(/^#/, ''))
        .filter(Boolean);

      uploadDocument({
        name: uploadFile.name,
        size: uploadFile.size,
        mimeType: uploadFile.type || 'application/octet-stream',
        dataUrl,
        projectId: uploadProjectId || activeProjectId || null,
        folderId: currentFolderId,
        tags: parsedTags,
        description: uploadDescription.trim() || undefined,
      });

      setUploadFile(null);
      setUploadTags('');
      setUploadDescription('');
      setShowUploadModal(false);
    };

    // Read as Data URL
    reader.readAsDataURL(uploadFile);
  };

  // Handle File Download
  const handleDownload = (doc: DocumentFile) => {
    const link = document.createElement('a');
    if (doc.dataUrl) {
      link.href = doc.dataUrl;
    } else {
      // Mock downloadable file content
      const blob = new Blob([`TUMCREATE Progress Archive\nDocument: ${doc.name}\nDescription: ${doc.description || 'N/A'}\nCreated: ${doc.createdAt}`], { type: 'text/plain' });
      link.href = URL.createObjectURL(blob);
    }
    link.download = doc.name;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
              {title || 'Documents & Research Files'}
            </h3>
            <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold">
              {scopedDocuments.length} files
            </span>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 flex-wrap">
            {!projectId && (
              <select
                value={selectedProjectFilter}
                onChange={(e) => {
                  setSelectedProjectFilter(e.target.value);
                  setCurrentFolderId(null);
                }}
                className="px-2.5 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-medium focus:outline-none"
              >
                <option value="all">All Projects & Lab Folders</option>
                {projects.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}

            <button
              onClick={() => setShowFolderModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold shadow-xs transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5 text-zinc-500" />
              <span>New Folder</span>
            </button>

            <button
              onClick={() => {
                setUploadProjectId(activeProjectId || '');
                setShowUploadModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Upload Document</span>
            </button>
          </div>
        </div>

        {/* Breadcrumbs & Search & View Mode */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          
          {/* Breadcrumb path */}
          <nav className="flex items-center gap-1 text-xs overflow-x-auto py-1 scrollbar-none">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.id || 'root'}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-zinc-400 flex-shrink-0" />}
                <button
                  onClick={() => {
                    setCurrentFolderId(crumb.id);
                    setSearchQuery('');
                  }}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg font-medium transition-colors ${
                    crumb.id === currentFolderId
                      ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-bold'
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100 dark:hover:text-zinc-200 dark:hover:bg-zinc-800'
                  }`}
                >
                  {idx === 0 && <Home className="w-3.5 h-3.5" />}
                  <span>{crumb.name}</span>
                </button>
              </React.Fragment>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {/* Search within files */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                placeholder="Search documents & tags..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 w-48 sm:w-56 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center bg-zinc-100 dark:bg-zinc-800 p-0.5 rounded-xl border border-zinc-200 dark:border-zinc-700">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg ${viewMode === 'grid' ? 'bg-white dark:bg-zinc-700 text-blue-600 shadow-2xs' : 'text-zinc-400'}`}
                title="Grid View"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-lg ${viewMode === 'list' ? 'bg-white dark:bg-zinc-700 text-blue-600 shadow-2xs' : 'text-zinc-400'}`}
                title="List View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Explorer Content */}
      <div className="space-y-4">
        
        {/* Folders Section (if any subfolders exist) */}
        {currentSubFolders.length > 0 && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider px-1">
              Folders ({currentSubFolders.length})
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {currentSubFolders.map((folder) => {
                const docCount = documents.filter(d => d.folderId === folder.id).length;
                const proj = folder.projectId ? projectsMap.get(folder.projectId) : null;
                return (
                  <div
                    key={folder.id}
                    className="group bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3.5 flex items-center justify-between hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-xs transition-all cursor-pointer"
                    onClick={() => {
                      setCurrentFolderId(folder.id);
                      setSearchQuery('');
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 group-hover:scale-105 transition-transform">
                        <FolderIcon className="w-5 h-5 fill-amber-500/20" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate group-hover:text-blue-600 dark:group-hover:text-blue-400">
                          {folder.name}
                        </h4>
                        <div className="flex items-center gap-1.5 text-[11px] text-zinc-400">
                          <span>{docCount} {docCount === 1 ? 'item' : 'items'}</span>
                          {proj && (
                            <>
                              <span>&bull;</span>
                              <span className="truncate max-w-[120px]">{proj.name}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteFolder(folder.id);
                      }}
                      title="Delete Folder"
                      className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Files Section */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider px-1">
            Documents & Files ({currentDocs.length})
          </span>

          {currentDocs.length === 0 && currentSubFolders.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-zinc-900 rounded-3xl border border-dashed border-zinc-200 dark:border-zinc-800 space-y-3">
              <UploadCloud className="w-10 h-10 mx-auto text-zinc-300 dark:text-zinc-600" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {searchQuery ? 'No documents match your search query.' : 'This folder is empty.'}
                </p>
                <p className="text-[11px] text-zinc-400 max-w-sm mx-auto">
                  Upload research datasets, simulation scripts, specifications, or CAD models to share with project collaborators.
                </p>
              </div>
              <button
                onClick={() => {
                  setUploadProjectId(activeProjectId || '');
                  setShowUploadModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload First File</span>
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            /* Grid View */
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentDocs.map((doc) => {
                const uploader = usersMap.get(doc.uploadedBy);
                const proj = doc.projectId ? projectsMap.get(doc.projectId) : null;
                return (
                  <div
                    key={doc.id}
                    className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between gap-3 shadow-xs hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors group"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          {getFileIcon(doc.mimeType, doc.name)}
                          <div className="min-w-0">
                            <h4 
                              onClick={() => setPreviewDoc(doc)}
                              className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate cursor-pointer hover:text-blue-600 dark:hover:text-blue-400"
                              title={doc.name}
                            >
                              {doc.name}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] text-zinc-400 mt-0.5">
                              <span>{formatSize(doc.size)}</span>
                              <span>&bull;</span>
                              <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {doc.description && (
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                          {doc.description}
                        </p>
                      )}

                      {/* Tags */}
                      {doc.tags && doc.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {doc.tags.map(tag => (
                            <span key={tag} className="text-[10px] px-1.5 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-medium">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer with Uploader & Actions */}
                    <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 truncate">
                        <UserIcon className="w-3 h-3 text-zinc-400" />
                        <span className="truncate">{uploader?.name || 'Researcher'}</span>
                      </div>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          title="Preview Document"
                          className="p-1.5 text-zinc-400 hover:text-blue-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => handleDownload(doc)}
                          title="Download File"
                          className="p-1.5 text-zinc-400 hover:text-emerald-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          onClick={() => deleteDocument(doc.id)}
                          title="Delete File"
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* List View */
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-xs">
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {currentDocs.map((doc) => {
                  const uploader = usersMap.get(doc.uploadedBy);
                  const proj = doc.projectId ? projectsMap.get(doc.projectId) : null;
                  return (
                    <div
                      key={doc.id}
                      className="p-3 sm:px-4 flex items-center justify-between gap-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {getFileIcon(doc.mimeType, doc.name)}
                        <div className="min-w-0">
                          <h4 
                            onClick={() => setPreviewDoc(doc)}
                            className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate cursor-pointer hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            {doc.name}
                          </h4>
                          <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                            <span>{formatSize(doc.size)}</span>
                            <span>&bull;</span>
                            <span>{uploader?.name || 'Researcher'}</span>
                            {proj && (
                              <>
                                <span>&bull;</span>
                                <span className="text-blue-600 dark:text-blue-400 font-medium">{proj.name}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => setPreviewDoc(doc)}
                          title="Preview Document"
                          className="p-1.5 text-zinc-400 hover:text-blue-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDownload(doc)}
                          title="Download File"
                          className="p-1.5 text-zinc-400 hover:text-emerald-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteDocument(doc.id)}
                          title="Delete File"
                          className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Folder Modal */}
      {showFolderModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 w-full max-w-sm shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <FolderPlus className="w-5 h-5 text-amber-500" />
                <span>Create New Folder</span>
              </h3>
              <button
                onClick={() => setShowFolderModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateFolder} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Folder Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="e.g. Simulation Results, Architecture Specs"
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowFolderModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors"
                >
                  Create Folder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 w-full max-w-md shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <UploadCloud className="w-5 h-5 text-blue-600" />
                <span>Upload Document / File</span>
              </h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFileUpload} className="space-y-3.5">
              {/* File Dropzone */}
              <div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setUploadFile(e.target.files[0]);
                    }
                  }}
                  className="hidden"
                />

                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-zinc-300 dark:border-zinc-700 hover:border-blue-500 rounded-2xl p-6 text-center cursor-pointer bg-zinc-50 dark:bg-zinc-800/50 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-all"
                >
                  {uploadFile ? (
                    <div className="space-y-1">
                      <FileText className="w-8 h-8 mx-auto text-blue-600" />
                      <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                        {uploadFile.name}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        {formatSize(uploadFile.size)} &bull; Click to replace
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <UploadCloud className="w-8 h-8 mx-auto text-zinc-400" />
                      <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Click to browse or drop file here
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Supports PDF, CAD, Code, Datasets, Office Docs (up to 50MB)
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {!projectId && (
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                    Associate with Project (Optional)
                  </label>
                  <select
                    value={uploadProjectId}
                    onChange={(e) => setUploadProjectId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">General / Cross-Team Resource</option>
                    {projects.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Description / Context (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Test bench calibration run logs, schematic revision v2.1..."
                  value={uploadDescription}
                  onChange={(e) => setUploadDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                  Tags (Comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. battery, thermal, spec, cad"
                  value={uploadTags}
                  onChange={(e) => setUploadTags(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!uploadFile}
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-xl shadow-xs transition-colors"
                >
                  Upload File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {getFileIcon(previewDoc.mimeType, previewDoc.name)}
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
                    {previewDoc.name}
                  </h3>
                  <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                    <span>{formatSize(previewDoc.size)}</span>
                    <span>&bull;</span>
                    <span>Uploaded by {usersMap.get(previewDoc.uploadedBy)?.name || 'Researcher'}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewDoc)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Preview Content Area */}
            <div className="p-6 overflow-y-auto space-y-4 flex-1">
              {previewDoc.description && (
                <div className="bg-zinc-50 dark:bg-zinc-800/60 rounded-xl p-3 border border-zinc-200/60 dark:border-zinc-700/60">
                  <span className="text-[11px] font-semibold text-zinc-400 block mb-0.5">Description</span>
                  <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                    {previewDoc.description}
                  </p>
                </div>
              )}

              {previewDoc.mimeType.startsWith('image/') && previewDoc.dataUrl ? (
                <div className="flex justify-center bg-zinc-950/10 dark:bg-zinc-950/40 rounded-2xl p-4 border border-zinc-200 dark:border-zinc-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img 
                    src={previewDoc.dataUrl} 
                    alt={previewDoc.name} 
                    className="max-h-80 object-contain rounded-lg"
                  />
                </div>
              ) : (
                <div className="bg-zinc-50 dark:bg-zinc-950/50 rounded-2xl p-8 border border-zinc-200 dark:border-zinc-800 text-center space-y-3">
                  <FileText className="w-12 h-12 mx-auto text-blue-500" />
                  <div>
                    <h4 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">{previewDoc.name}</h4>
                    <p className="text-xs text-zinc-400 mt-1">
                      File format: {previewDoc.mimeType}
                    </p>
                  </div>
                  <p className="text-xs text-zinc-500 max-w-sm mx-auto">
                    Click the download button above to save and view this file in your native application.
                  </p>
                </div>
              )}

              {/* Tags */}
              {previewDoc.tags && previewDoc.tags.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] text-zinc-400 font-medium">Tags:</span>
                  {previewDoc.tags.map(t => (
                    <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 font-semibold">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
