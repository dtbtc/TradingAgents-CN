/**
 * 智能体思考过程展示组件
 * 可折叠展示每个智能体的实时思考过程
 */

import { useState } from 'react';
import { ChevronDown, ChevronUp, Brain } from 'lucide-react';

interface AgentThinkingPanelProps {
  agentName: string;
  content: string;
  isActive: boolean; // 是否正在思考
}

export function AgentThinkingPanel({ agentName, content, isActive }: AgentThinkingPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  if (!content) return null;

  return (
    <div className="border border-border rounded-lg overflow-hidden bg-card">
      {/* 标题栏 */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-3 hover:bg-accent/50 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Brain className={`w-4 h-4 ${isActive ? 'text-primary animate-pulse' : 'text-muted-foreground'}`} />
          <span className="font-medium text-sm">{agentName} 的思考过程</span>
          {isActive && (
            <span className="text-xs text-primary">正在思考...</span>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <ChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>

      {/* 内容区域 */}
      {isExpanded && (
        <div className="p-4 border-t border-border bg-muted/30">
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <pre className="whitespace-pre-wrap text-xs leading-relaxed font-mono bg-background p-3 rounded border border-border overflow-auto max-h-96">
              {content}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
