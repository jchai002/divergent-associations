// utils/format.ts
export const toCamelCase = (obj: Record<string, any>): Record<string, any> => {
  if (Array.isArray(obj)) {
    return obj.map((item) => toCamelCase(item));
  } else if (obj !== null && typeof obj === 'object') {
    return Object.keys(obj).reduce((acc, key) => {
      const camelKey = key.replace(/_([a-z])/g, (_, char) => char.toUpperCase());
      acc[camelKey] = toCamelCase(obj[key]);
      return acc;
    }, {} as Record<string, any>);
  }
  return obj;
};

export const toSnakeCase = (str: string): string =>
  str
    .replace(/([A-Z])/g, "_$1")
    .replace(/[\s-]/g, "_")
    .toLowerCase();



interface Word {
  word: string;
  order: number;
}

export function processWords(words: Word[] | string[]): string[] {
  // Normalize input to Word[]
  const normalizedWords: Word[] =
    typeof words[0] === 'string'
      ? (words as string[]).map((word, index) => ({ word, order: index }))
      : (words as Word[]);

  // Sort words by their `order`
  const sortedWords = [...normalizedWords].sort((a, b) => a.order - b.order);

  const result: string[] = [];

  for (let i = 0; i < 10; i++) {
    const matchingWord = sortedWords.find((word) => word.order === i);
    if (matchingWord) {
      result.push(`(${i + 1}) ${matchingWord.word}`);
    } else if (result.length > 0) {
      // If no word is found and the result array has words, repeat the last word
      const lastWord = result[result.length - 1].replace(/^\(\d+\)\s/, ''); // Remove existing numbering
      result.push(`(${i + 1}) ${lastWord}`);
    }
  }

  // Ensure the result array has exactly 10 words
  return result.slice(0, 10);
}
