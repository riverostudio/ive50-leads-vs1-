
'use client';

import { useState, useEffect } from 'react';
import { useTaskManager, type Task } from '@/hooks/use-task-manager';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CheckCircle, AlertTriangle } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function TaskCompletionDialog() {
    const { tasks } = useTaskManager();
    const [completedTask, setCompletedTask] = useState<Task | null>(null);
    const [processedTaskIds, setProcessedTaskIds] = useState<Set<string>>(new Set());
    const router = useRouter();

    useEffect(() => {
        const newCompletedTask = tasks.find(t => (t.status === 'completed' || t.status === 'error') && !processedTaskIds.has(t.id));
        if (newCompletedTask) {
            setCompletedTask(newCompletedTask);
            setProcessedTaskIds(prev => new Set(prev).add(newCompletedTask.id));
        }
    }, [tasks, processedTaskIds]);

    const handleViewResult = () => {
        if (!completedTask) return;
        
        if (completedTask.candidate) {
            router.push(`/dashboard/search?candidateId=${completedTask.candidate.id}`);
        } else if (completedTask.name.startsWith('Búsqueda')) {
            router.push('/dashboard/search');
        }

        handleClose();
    };

    const handleClose = () => {
        setCompletedTask(null);
    };

    if (!completedTask) {
        return null;
    }
    
    const isError = completedTask.status === 'error';
    const isSearchTask = completedTask.name.startsWith('Búsqueda');

    return (
        <Dialog open={!!completedTask} onOpenChange={(open) => !open && handleClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        {isError ? <AlertTriangle className="w-6 h-6 text-destructive" /> : <CheckCircle className="w-6 h-6 text-emerald-500" />}
                        {isError ? 'Tarea fallida' : 'Tarea Completada'}
                    </DialogTitle>
                    <DialogDescription className="pt-2">
                        {isError 
                            ? `La tarea "${completedTask.name}" ha fallado.`
                            : `La tarea "${completedTask.name}" se ha completado.`
                        }
                    </DialogDescription>
                </DialogHeader>
                
                {isError && (
                    <div className="my-2 rounded-md border border-destructive/50 bg-destructive/10 p-3">
                        <pre className="text-sm font-mono whitespace-pre-wrap text-destructive">
                            {completedTask.error}
                        </pre>
                    </div>
                )}

                <DialogFooter>
                    <Button variant="ghost" onClick={handleClose}>Cerrar</Button>
                    {!isError && (
                        <Button onClick={handleViewResult}>
                            {isSearchTask ? 'Ver Resultados' : 'Ver Resultado'}
                        </Button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
