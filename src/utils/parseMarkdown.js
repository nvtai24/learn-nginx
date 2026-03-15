export function parseSections(markdown) {
  const sectionRegex = /^## (.+)$/gm;
  const matches = [...markdown.matchAll(sectionRegex)];

  return matches.map((match, i) => {
    const title = match[1];
    const start = match.index;
    const end = i + 1 < matches.length ? matches[i + 1].index : markdown.length;
    const content = markdown.slice(start, end).trim();
    const numMatch = title.match(/^(\d+)\.\s+(.+)$/);
    const id = `section-${i}`;
    const icons = [
      '🌐','⚙️','🏗️','📄','📋','📁','🖥️','🔄','⚖️','🔒',
      '🗜️','💾','🚦','🛡️','📊','🐳','🧪','📝','📌','📎'
    ];
    return {
      id,
      number: numMatch ? numMatch[1] : String(i + 1),
      title: numMatch ? numMatch[2] : title,
      fullTitle: title,
      content,
      icon: icons[i] || '📌',
    };
  });
}

export function getIntro(markdown) {
  const firstSection = markdown.indexOf('\n## ');
  return markdown.slice(0, firstSection > 0 ? firstSection : 500).trim();
}
