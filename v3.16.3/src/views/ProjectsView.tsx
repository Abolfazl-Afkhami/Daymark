// src/views/ProjectsView.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { db } from '@/db/client';
import { projects, categories, tasks } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import { createProjectAction } from '@/application/actions/project-actions';
import { deleteProjectAction } from '@/application/actions/delete-actions';
import { TaskChecklist } from '@/components/projects/TaskChecklist';
import { DeleteConfirmButton } from '@/components/ui/DeleteConfirmButton';
import { Plus, FolderKanban, CheckSquare, Layers, X } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function ProjectsView() {
  const { t } = useI18n();
  const [loading, setLoading] = useState(true);
  const [allProjects, setAllProjects] = useState<any[]>([]);
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [projectTasks, setProjectTasks] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const cats = await db.select().from(categories).all();
      setAllCategories(cats);
      if (cats.length > 0 && !categoryId) {
        setCategoryId(cats[0]!.id);
      }

      const projs = await db
        .select({
          id: projects.id,
          title: projects.title,
          description: projects.description,
          status: projects.status,
          categoryId: projects.categoryId,
          categoryName: categories.name,
          categoryColor: categories.colorHex,
        })
        .from(projects)
        .innerJoin(categories, eq(projects.categoryId, categories.id))
        .orderBy(desc(projects.createdAt))
        .all();

      setAllProjects(projs);
      if (projs.length > 0 && !selectedProjectId) {
        setSelectedProjectId(projs[0]!.id);
      }
    } catch (err) {
      console.error('Failed to load projects:', err);
    } finally {
      setLoading(false);
    }
  }, [categoryId, selectedProjectId]);

  const loadTasksForSelected = useCallback(async (projId: string) => {
    try {
      const tList = await db
        .select()
        .from(tasks)
        .where(eq(tasks.projectId, projId))
        .all();
      setProjectTasks(tList);
    } catch (err) {
      console.error('Failed to load project tasks:', err);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedProjectId) {
      loadTasksForSelected(selectedProjectId);
    }
  }, [selectedProjectId, loadTasksForSelected]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    const res = await createProjectAction({
      title: title.trim(),
      description: description.trim() || null,
      categoryId: categoryId || allCategories[0]?.id || '',
    });
    setIsSubmitting(false);

    if (res && res.success) {
      setShowModal(false);
      setTitle('');
      setDescription('');
      loadData();
    }
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProjectAction(id);
    setSelectedProjectId(null);
    loadData();
  };

  const activeProject = allProjects.find((p) => p.id === selectedProjectId);

  if (loading) {
    return <div className="p-8 text-center text-xs text-text-muted">{t.common.loading}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-text-main">
            {t.projects.title}
          </h2>
          <p className="text-xs text-text-muted mt-0.5">
            {t.projects.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-white font-medium text-xs hover:opacity-95 shadow-xs transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>{t.projects.newProject}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column: Projects List */}
        <div className="space-y-2">
          <h3 className="text-xs font-bold text-text-muted uppercase tracking-wider px-1">
            {t.projects.title} ({allProjects.length})
          </h3>

          {allProjects.length === 0 ? (
            <div className="text-center py-8 text-xs text-text-muted border border-dashed border-border-subtle rounded-xl">
              {t.projects.noProjectsYet}
            </div>
          ) : (
            allProjects.map((proj) => {
              const isSelected = proj.id === selectedProjectId;
              return (
                <div
                  key={proj.id}
                  onClick={() => setSelectedProjectId(proj.id)}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-accent/10 border-accent/40 shadow-xs'
                      : 'bg-surface border-border-subtle hover:border-accent/30'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-6 rounded-full shrink-0"
                      style={{ backgroundColor: proj.categoryColor || '#3B82F6' }}
                    />
                    <div className="min-w-0">
                      <h4 className="text-sm font-bold text-text-main truncate">{proj.title}</h4>
                      <p className="text-[11px] text-text-muted truncate">{proj.categoryName}</p>
                    </div>
                  </div>

                  <DeleteConfirmButton
                    itemLabel={proj.title}
                    onDelete={() => handleDeleteProject(proj.id)}
                    confirmText={t.common.delete}
                  />
                </div>
              );
            })
          )}
        </div>

        {/* Right 2 Columns: Selected Project Tasks */}
        <div className="md:col-span-2">
          {activeProject ? (
            <div className="bg-surface border border-border-subtle rounded-xl p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-border-subtle">
                <div className="flex items-center gap-2.5">
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: activeProject.categoryColor || '#3B82F6' }}
                  />
                  <div>
                    <h3 className="font-bold text-base text-text-main">{activeProject.title}</h3>
                    {activeProject.description && (
                      <p className="text-xs text-text-muted mt-0.5">{activeProject.description}</p>
                    )}
                  </div>
                </div>
                <span className="text-xs px-2 py-0.5 rounded bg-elevated text-text-muted font-medium">
                  {t('projects.tasksCompletedCount').replace('{done}', String(projectTasks.filter((t) => t.status === 'DONE').length)).replace('{total}', String(projectTasks.length))}
                </span>
              </div>

              <TaskChecklist
                projectId={activeProject.id}
                tasks={projectTasks}
                onRefresh={() => loadTasksForSelected(activeProject.id)}
              />
            </div>
          ) : (
            <div className="bg-surface border border-dashed border-border-subtle rounded-xl p-12 text-center text-xs text-text-muted">
              {t.projects.noProjectsYet}
            </div>
          )}
        </div>
      </div>

      {/* Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-md bg-surface border border-border-subtle rounded-2xl p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-text-main">{t.projects.newProject}</h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg hover:bg-elevated text-text-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t.common.title}</label>
              <input
                type="text"
                required
                placeholder={t.common.titlePlaceholder}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t.focus.categoryLabel}</label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent"
              >
                {allCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {t('category.' + c.id, c.name)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-text-muted">{t.common.description} ({t.common.optional})</label>
              <textarea
                rows={3}
                placeholder={t.common.descPlaceholder}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border-subtle bg-canvas text-sm focus:outline-none focus:ring-1 focus:ring-accent resize-none"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs text-text-muted hover:bg-elevated rounded-lg"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !title.trim()}
                className="px-4 py-2 text-xs bg-accent text-white font-semibold rounded-lg hover:opacity-95 disabled:opacity-50"
              >
                {t.common.create}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
