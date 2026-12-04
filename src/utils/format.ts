export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;

export const formatDate = (date: Date) => date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
