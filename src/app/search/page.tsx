'use client';

import React, { useState, useMemo } from 'react';
import { useStore } from '@/lib/store';
import { UpdateCard } from '@/components/feed/UpdateCard';
import { 
  Search, 
  Download, 
  Filter, 
  Calendar, 
  FolderKanban, 
  User as UserIcon, 
  Sparkles,
  FileSpreadsheet
} from 'lucide-react';

export default function SearchPage() {
  const { visibleUpdates, projects, users, projectsMap, usersMap } = useStore();

  const [query, setQuery] = useState('');
  const [selectedProject, setSelectedProject] = useState('all');
  const [selectedAuthor, setSelectedAuthor] = useState('all');
  const [selectedType, setSelectedType] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const searchResults = useMemo(() => {
    return visibleUpdates.filter((upd) => {
      // Query search in text, tags, author name, and project name
      if (query.trim()) {
        const q = query.toLowerCase();
        const author = usersMap.get(upd.authorId);
        const project = upd.projectId ? projectsMap.get(upd.projectId) : null;
        
        const inText = upd.text.toLowerCase().includes(q);
        const inTags = upd.tags.some(t => t.toLowerCase().includes(q));
        const inAuthor = author?.name.toLowerCase().includes(q);
        const inProject = project?.name.toLowerCase().includes(q);

        if (!inText && !inTags && !inAuthor && !inProject) return false;
      }

      if (selectedProject !== 'all' && upd.projectId !== selectedProject) return false;
      if (selectedAuthor !== 'all' && upd.authorId !== selectedAuthor) return false;
      if (selectedType !== 'all' && upd.updateType !== selectedType) return false;

      if (dateFrom && new Date(upd.createdAt) < new Date(dateFrom)) return false;
      if (dateTo) {
        const nextDay = new Date(dateTo);
        nextDay.setDate(nextDay.getDate() + 1);
        if (new Date(upd.createdAt) >= nextDay) return false;
      }

      return true;
    });
  }, [visibleUpdates, query, selectedProject, selectedAuthor, selectedType, dateFrom, dateTo, usersMap, projectsMap]);

  // Export to CSV (PRD Section 13)
  const handleExportCSV = () => {
    if (searchResults.length === 0) return;

    const headers = ['ID', 'Author', 'Project', 'Type', 'Visibility', 'Date', 'Text', 'Tags'];
    const rows = searchResults.map(u => {
      const author = usersMap.get(u.authorId)?.name || u.authorId;
      const project = u.projectId ? projectsMap.get(u.projectId)?.name || '' : 'General';
      const cleanText = `"${u.text.replace(/"/g, '""')}"`;
      const tags = `"${u.tags.join(', ')}"`;
      return [u.id, author, project, u.updateType, u.visibility, u.createdAt, cleanText, tags].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `TUMCREATE_Progress_Export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2.5">
            <Search className="w-6 h-6 text-blue-600" />
            Search & Historical Research Context
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
            Search historical findings, technical decisions, and past milestones across authorised research spaces.
          </p>
        </div>

        {/* CSV Export Button (PRD Section 13) */}
        <button
          onClick={handleExportCSV}
          disabled={searchResults.length === 0}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 disabled:opacity-50 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Download className="w-4 h-4 text-zinc-500" />
          <span>Export CSV ({searchResults.length})</span>
        </button>
      </div>

      {/* Filter Box */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-xs space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by keywords, hypotheses, battery chemistry, algorithms, authors..."
            className="w-full pl-9 pr-4 py-2.5 text-xs bg-zinc-50 dark:bg-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-700 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>

        {/* Quick Tag Suggestion Chips (PRD Section 13) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider whitespace-nowrap mr-1">
            Trending Topics:
          </span>
          {['#battery', '#thermal', '#fpga', '#hardware', '#dispatch', '#simulation', '#lab-results', '#blocker'].map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setQuery(query === tag.replace('#', '') ? '' : tag.replace('#', ''))}
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer border ${
                query.toLowerCase() === tag.replace('#', '').toLowerCase()
                  ? 'bg-blue-600 text-white border-blue-600 shadow-2xs font-semibold'
                  : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div>
            <label className="block text-[11px] font-medium text-zinc-500 mb-1">Project</label>
            <select
              value={selectedProject}
              onChange={(e) => setSelectedProject(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            >
              <option value="all">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 mb-1">Researcher / Lead</label>
            <select
              value={selectedAuthor}
              onChange={(e) => setSelectedAuthor(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            >
              <option value="all">All Researchers</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 mb-1">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-500 mb-1">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-2.5 py-1.5 bg-zinc-50 dark:bg-zinc-800 rounded-lg border border-zinc-200 dark:border-zinc-700 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-zinc-500 font-medium px-1">
        <span>Found {searchResults.length} authorised research record(s)</span>
      </div>

      {/* Results List */}
      <div className="space-y-3.5">
        {searchResults.map((update) => (
          <UpdateCard key={update.id} update={update} />
        ))}

        {searchResults.length === 0 && (
          <div className="p-12 text-center text-xs text-zinc-400 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/50">
            No updates found matching your search query and filters.
          </div>
        )}
      </div>
    </div>
  );
}
