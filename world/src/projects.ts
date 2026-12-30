import { t } from '../../i18n.js';
// Public projects in progress.
export interface ActiveProject {
  title: string;
  detail: string;
  tag?: string;
}
export const activeProjects: ActiveProject[] = [
  {
    title: 'Meine 3D-Welt',
    detail: 'Ein interaktiver Raum für Portfolio, Musik und Fussball.',
    tag: 'INTERAKTIVES PORTFOLIO',
  },
  { title: 'MyStudy', detail: 'Digitale Hilfetickets und Kommunikation im Unterricht.', tag: 'FRONTEND & DESIGN' },
  { title: 'Srce za bližnje', detail: 'Einsatzzeiten für Freiwillige einfach erfassen.', tag: 'FREIWILLIGEN-APP' },
].map((project) => ({ ...project, title: t(project.title), detail: t(project.detail), tag: t(project.tag) }));
