import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { ExpandMoreIcon } from '../icons';

export interface CollapsibleProps {
  id: string;
  title: string;
  children: ReactNode;
  defaultExpanded?: boolean;
}

/** Collapsed-by-default section for technical detail that should not crowd a screen. */
export function Collapsible({ id, title, children, defaultExpanded = false }: CollapsibleProps) {
  return (
    <Accordion
      disableGutters
      variant="outlined"
      defaultExpanded={defaultExpanded}
      slotProps={{ transition: { unmountOnExit: true } }}
    >
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        aria-controls={`${id}-content`}
        id={`${id}-header`}
      >
        <Typography component="h3" variant="subtitle2">
          {title}
        </Typography>
      </AccordionSummary>
      <AccordionDetails id={`${id}-content`}>{children}</AccordionDetails>
    </Accordion>
  );
}
