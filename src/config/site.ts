export const siteCopy = {
  siteName: 'RAMPART',
  defaultTitle: 'RAMPART',
  /** Meta description for pages without their own (the 404 page). Pages with a description show it as their lede. */
  defaultDescription: 'A digital garden for building a career in cybersecurity through hands-on work, research, and reflection.',
  navigation: { posts: 'Posts' },
  /** Header search (src/components/HeaderSearch.astro). */
  search: { label: 'Search posts', placeholder: 'Search', viewAll: 'View all', result: 'result', noMatch: 'no posts match' },
  github: { handle: 'jdrudev', url: 'https://github.com/jdrudev' },
  footer: { label: 'jdru.dev' },
  /** Eyebrow on every page that doesn't set its own. */
  eyebrow: 'Home Lab / Research / HTB / Findings',
  home: {
    title: 'Rampart',
    /** The homepage lede, and its meta description. */
    introduction: 'A working record of building a career in cybersecurity: home lab experiments, Hack The Box practice, research, ideas, and personal projects.',
    browsePosts: 'Browse posts',
    recentPosts: 'Recent posts',
    allPosts: 'All posts'
  },
  posts: {
    /** Accessible name for the posts title, which only shows the rotating word. */
    title: 'Posts',
    /** The posts page lede, and its meta description. */
    introduction: "Everything I've written up: home lab builds, Hack The Box boxes, research notes and side projects. Search it or filter by tag.",
    titleWords: [
      'Projects', 'Findings', 'Stuff', ':)',
      'Writeups', 'Builds', 'Hacks', "@('_')@",
      'Notes', 'Exploits', 'Loot', '>_',
      'Labs', 'Payloads', 'Ideas', 'Musings', '0xDEAD',
      'Logs', 'Rambles', 'Flags'
    ],
    searchPlaceholder: 'Search here ...',
    /** Filter readout: "03 / 12 posts". */
    countSeparator: '/',
    countNoun: 'post',
    allFilter: 'All',
    emptySearch: 'No posts match that search.',
    backLink: 'All posts'
  },
  notFound: {
    title: '404 | Rampart',
    code: '404',
    /** Accessible name for the glitching code. */
    label: '404: page not found',
    eyebrow: 'Error / Page not found',
    /** Status line: "~$ cd /missing/path/: no such file or directory". */
    command: 'cd',
    message: 'no such file or directory',
    home: 'Home',
    posts: 'Browse posts'
  }
} as const;