import type { FC } from 'react';
import { Link } from 'react-router';

import { blocksOf, type Span, spansOf } from '@utils';

import { useProject } from './ProjectContext';

const Line: FC<{ spans: Span[] }> = ({ spans }) => {
  const { project, linkTo } = useProject();
  return spans.map((span, index) => {
    const key = `${index}-${span.text}`;
    switch (span.kind) {
      case 'bold':
        return <strong key={key}>{span.text}</strong>;
      case 'italic':
        return <em key={key}>{span.text}</em>;
      case 'code':
        return (
          <code key={key} dir="ltr">
            {span.text}
          </code>
        );
      case 'person':
        return (
          <span key={key} className="called">
            @{span.text}
          </span>
        );
      case 'issue': {
        const [projectKey, number] = span.text.split('-');
        const issue = projectKey === project.key ? project.issues.find((each) => String(each.number) === number) : undefined;
        if (!issue) return span.text;
        return (
          <Link key={key} to={linkTo(issue.number)} title={issue.title}>
            {span.text}
          </Link>
        );
      }
      case 'link':
        return (
          <a key={key} href={span.url} target="_blank" rel="noopener noreferrer nofollow">
            {span.text}
          </a>
        );
      default:
        return span.text;
    }
  });
};

/** What somebody wrote, drawn: headings, lists, code, people and issues that are named. */
export const Prose: FC<{ text: string }> = ({ text }) => (
  <div className="prose" dir="auto">
    {blocksOf(text).map((block, index) => {
      const key = `${index}-${block.kind}`;
      if (block.kind === 'code')
        return (
          <pre key={key} dir="ltr">
            <code>{block.text}</code>
          </pre>
        );
      if (block.kind === 'heading')
        return (
          <h4 key={key}>
            <Line spans={block.spans} />
          </h4>
        );
      const lines = block.items.map((spans, place) => ({ spans, key: `${place}-${spans[0]?.text ?? ''}` }));
      if (block.kind === 'bullets' || block.kind === 'numbers') {
        const List = block.kind === 'bullets' ? 'ul' : 'ol';
        return (
          <List key={key}>
            {lines.map((line) => (
              <li key={line.key}>
                <Line spans={line.spans} />
              </li>
            ))}
          </List>
        );
      }
      const Box = block.kind === 'quote' ? 'blockquote' : 'div';
      return (
        <Box key={key}>
          {lines.map((line) => (
            <p key={line.key}>
              <Line spans={line.spans} />
            </p>
          ))}
        </Box>
      );
    })}
  </div>
);
/** One line of it, for where there is only room for that. */
export const ProseLine: FC<{ text: string }> = ({ text }) => <Line spans={spansOf(text.replace(/\s+/g, ' ').slice(0, 160))} />;
