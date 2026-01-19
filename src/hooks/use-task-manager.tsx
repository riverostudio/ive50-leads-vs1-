
'use client';

import { useState, createContext, useContext, useMemo, ReactNode, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { ProspectCandidate } from '@/lib/types';

export type TaskStatus = 'running' | 'completed' | 'error';

export interface Task {
    id: string;
    name: string;
    status: TaskStatus;
    leadId?: string;
    candidate?: ProspectCandidate;
    result?: any;
    error?: string;
    startedAt: Date;
    completedAt?: Date;
}

interface TaskManagerState {
    tasks: Task[];
    runTask: (name: string, options: { candidate?: ProspectCandidate | null, leadId?: string }, promise: Promise<any>) => string;
    clearTask: (taskId: string) => void;
    getTaskForCandidate: (candidateId: string, taskNamePrefix: string) => Task | undefined;
    getTaskForLead: (leadId: string, taskNamePrefix: string) => Task | undefined;
}

const TaskManagerContext = createContext<TaskManagerState | undefined>(undefined);

export function TaskManagerProvider({ children }: { children: ReactNode }) {
    const [tasks, setTasks] = useState<Task[]>([]);

    const runTask = useCallback((name: string, options: { candidate?: ProspectCandidate | null, leadId?: string }, promise: Promise<any>): string => {
        const taskId = uuidv4();
        const newTask: Task = {
            id: taskId,
            name,
            status: 'running',
            candidate: options.candidate || undefined,
            leadId: options.leadId,
            startedAt: new Date(),
        };

        setTasks(prev => [...prev, newTask]);

        promise.then(result => {
            // Server actions can resolve with an object containing an 'error' property
            if (result && result.error) {
                setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'error', error: result.error, completedAt: new Date() } : t));
            } else {
                setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'completed', result, completedAt: new Date() } : t));
            }
        }).catch(error => {
            // This catches network errors or unhandled exceptions from the server action
            setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'error', error: error.message || 'An unexpected error occurred.', completedAt: new Date() } : t));
        });

        return taskId;
    }, []);

    const clearTask = useCallback((taskId: string) => {
        setTasks(prev => prev.filter(t => t.id !== taskId));
    }, []);
    
    const getTaskForCandidate = useCallback((candidateId: string, taskNamePrefix: string): Task | undefined => {
        return tasks
            .filter(t => t.candidate?.id === candidateId && t.name.startsWith(taskNamePrefix))
            .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())[0];
    }, [tasks]);

    const getTaskForLead = useCallback((leadId: string, taskNamePrefix: string): Task | undefined => {
        return tasks
            .filter(t => t.leadId === leadId && t.name.startsWith(taskNamePrefix))
            .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())[0];
    }, [tasks]);

    const value = useMemo(() => ({
        tasks,
        runTask,
        clearTask,
        getTaskForCandidate,
        getTaskForLead,
    }), [tasks, runTask, clearTask, getTaskForCandidate, getTaskForLead]);

    return (
        <TaskManagerContext.Provider value={value}>
            {children}
        </TaskManagerContext.Provider>
    );
}

export function useTaskManager() {
    const context = useContext(TaskManagerContext);
    if (context === undefined) {
        throw new Error('useTaskManager must be used within a TaskManagerProvider');
    }
    return context;
}
