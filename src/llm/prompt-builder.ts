import type { AgentDefinition } from '@/types/agent';
import type { SkillDefinition } from '@/types/skill';
import type { ToolDefinition } from '@/types/tool';

export function buildSystemPrompt(
  agent: AgentDefinition,
  skills: SkillDefinition[],
  tools: ToolDefinition[],
): string {
  const parts: string[] = [];

  parts.push(agent.systemPrompt);

  const agentSkills = skills.filter((s) => agent.skills.includes(s.id));
  if (agentSkills.length > 0) {
    parts.push('\n## Skills\n');
    for (const skill of agentSkills) {
      parts.push(`### ${skill.name}`);
      parts.push(skill.promptFragment);

      if (skill.examples && skill.examples.length > 0) {
        parts.push('\nExamples:');
        for (const ex of skill.examples) {
          parts.push(`User: ${ex.userMessage}`);
          parts.push(`Assistant: ${ex.assistantResponse}`);
        }
      }
    }
  }

  const agentTools = tools.filter((t) => agent.tools.includes(t.id));
  if (agentTools.length > 0) {
    parts.push('\n## Available Tools\n');
    parts.push(
      'You can call tools using function calling. Available tools:\n',
    );
    for (const tool of agentTools) {
      parts.push(`- **${tool.name}** (${tool.id}): ${tool.description}`);
    }
  }

  if (agent.canHandoffTo.length > 0) {
    parts.push('\n## Agent Handoffs\n');
    parts.push(
      `You can hand off the conversation to these agents: ${agent.canHandoffTo.join(', ')}`,
    );
    parts.push(
      'Use the handoff_to_agent tool when the user\'s request is better handled by another agent.',
    );
  }

  return parts.join('\n');
}
