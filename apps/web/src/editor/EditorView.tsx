import type { Analysis } from '@tarkeeb/core';
import { analysisStatus } from '@tarkeeb/core';
import { useState } from 'react';
import shell from '../app/Shell.module.css';
import { SentenceCard } from './SentenceCard.tsx';
import { type Tool, Toolbar } from './Toolbar.tsx';

export interface EditorViewProps {
  analysis: Analysis;
  bookTitle: string;
  position: number;
  total: number;
  prevHref: string | null;
  nextHref: string | null;
}

/** The editor page for one sentence. Read-only for now (no selection or editing yet). */
export function EditorView(p: EditorViewProps) {
  const [tool, setTool] = useState<Tool>('select');
  return (
    <>
      <Toolbar
        tool={tool}
        onTool={setTool}
        bookTitle={p.bookTitle}
        position={p.position}
        total={p.total}
        prevHref={p.prevHref}
        nextHref={p.nextHref}
        complete={analysisStatus(p.analysis) === 'complete'}
        hasSelection={false}
      />
      <main className={shell.workspace}>
        <SentenceCard analysis={p.analysis} position={p.position} />
      </main>
    </>
  );
}
