export const siteCopy = {
  siteName: 'RAMPART',
  defaultTitle: 'RAMPART',
  defaultDescription: 'A digital garden for building a career in cybersecurity through hands-on work, research, and reflection.',
  navigation: { posts: 'Posts' },
  github: { handle: 'jdrudev', url: 'https://github.com/jdrudev' },
  footer: { label: 'jdru.dev' },
  /** Eyebrow on every page that doesn't set its own. */
  eyebrow: 'Home Lab / Research / HTB / Findings',
  home: {
    title: 'Rampart',
    introduction: 'A working record of building a career in cybersecurity: home lab experiments, Hack The Box practice, research, ideas, and personal projects.',
    browsePosts: 'Browse posts',
    recentPosts: 'Recent posts',
    allPosts: 'All posts'
  },
  posts: {
    /** Accessible name for the posts title, which only shows the rotating word. */
    title: 'Posts',
    titleWords: ['Projects', 'Findings', 'Stuff', ':)', 'Writeups', "@('_')@"],
    searchPlaceholder: 'Search here ...',
    countOf: 'of',
    allFilter: 'All',
    emptySearch: 'No posts match that search.',
    backLink: 'All posts'
  }
} as const;