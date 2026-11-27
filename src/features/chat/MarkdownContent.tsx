import { Children, Fragment, type ReactNode } from 'react';
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';

const BREAK_MARKER = '\u2063BR\u2063';

/** Models emit `<br>` inside table cells; raw HTML is not rendered, so swap in a marker. */
function prepareMarkdown(source: string): string {
  return source.replace(/<br\s*\/?>/gi, BREAK_MARKER);
}

/** Turns break markers in text children back into real line breaks. */
function withBreaks(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (typeof child !== 'string' || !child.includes(BREAK_MARKER)) return child;
    return child.split(BREAK_MARKER).map((part, index) => (
      <Fragment key={index}>
        {index > 0 && <br />}
        {part}
      </Fragment>
    ));
  });
}

const components: Components = {
  p: ({ children }) => (
    <Typography variant="body2" sx={{ my: 0.5, overflowWrap: 'anywhere' }}>
      {withBreaks(children)}
    </Typography>
  ),
  li: ({ children }) => (
    <Typography component="li" variant="body2" sx={{ overflowWrap: 'anywhere' }}>
      {withBreaks(children)}
    </Typography>
  ),
  ul: ({ children }) => (
    <Box component="ul" sx={{ my: 0.5, pl: 3 }}>
      {children}
    </Box>
  ),
  ol: ({ children }) => (
    <Box component="ol" sx={{ my: 0.5, pl: 3 }}>
      {children}
    </Box>
  ),
  h1: ({ children }) => (
    <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mt: 1 }}>
      {children}
    </Typography>
  ),
  h2: ({ children }) => (
    <Typography variant="subtitle1" component="h3" sx={{ fontWeight: 700, mt: 1 }}>
      {children}
    </Typography>
  ),
  h3: ({ children }) => (
    <Typography variant="subtitle2" component="h4" sx={{ fontWeight: 700, mt: 1 }}>
      {children}
    </Typography>
  ),
  a: ({ href, children }) => (
    <Link href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </Link>
  ),
  code: ({ children }) => (
    <Box component="code" sx={{ fontFamily: 'monospace', bgcolor: 'action.selected', px: 0.5 }}>
      {children}
    </Box>
  ),
  table: ({ children }) => (
    <Box sx={{ overflowX: 'auto', my: 1 }}>
      <Table size="small">{children}</Table>
    </Box>
  ),
  thead: ({ children }) => <TableHead>{children}</TableHead>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children }) => (
    <TableCell component="th" sx={{ fontWeight: 700, verticalAlign: 'top' }}>
      {withBreaks(children)}
    </TableCell>
  ),
  td: ({ children }) => (
    <TableCell sx={{ verticalAlign: 'top', minWidth: '7rem', overflowWrap: 'break-word' }}>
      {withBreaks(children)}
    </TableCell>
  ),
};

/** Renders assistant Markdown (GFM tables, lists, emphasis) without allowing raw HTML. */
export function MarkdownContent({ source }: { source: string }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={components}>
      {prepareMarkdown(source)}
    </Markdown>
  );
}
