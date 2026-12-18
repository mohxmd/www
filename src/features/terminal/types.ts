export type TerminalProject = {
  name: string;
  description: string;
  githubUrl: string;
  homepageUrl: string | null;
};

export type TerminalPost = {
  id: string;
  title: string;
};

export type TerminalContact = {
  label: string;
  text: string;
  href: string;
};

export type TerminalPayload = {
  projects: TerminalProject[];
  posts: TerminalPost[];
  contacts: TerminalContact[];
};
