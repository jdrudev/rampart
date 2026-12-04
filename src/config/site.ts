export const siteCopy = {
  siteName: 'RAMPART',
  defaultTitle: 'RAMPART',
  defaultDescription: 'A digital garden for building a career in cybersecurity through hands-on work, research, and reflection.',
  navigation: { posts: 'Posts' },
  footer: { label: 'jdru.dev' },
  home: {
    eyebrow: 'Home Lab / Research / HTB / Findings',
    title: 'Rampart',
    introduction: 'A working record of building a career in cybersecurity: home lab experiments, Hack The Box practice, research, ideas, and personal projects.',
    browsePosts: 'Browse posts',
    recentPosts: 'Recent posts',
    allPosts: 'All posts'
  },
  posts: {
    title: 'Rampart:',
    titlePrefix: 'All my',
    titleWords: ['projects', 'findings', 'homelab', 'shenanigans', 'writeups'],
    searchPlaceholder: 'Search here ...',
    allFilter: 'All',
    emptySearch: 'No posts match that search.',
    backLink: 'All posts'
  }
} as const;