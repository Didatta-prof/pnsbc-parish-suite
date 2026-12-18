const fs = require('fs');
let code = fs.readFileSync('src/pages/Home.tsx', 'utf8');

code = code.replace(/const \[showMissas, setShowMissas\] = useState\(false\);\s*const \[showDonations, setShowDonations\] = useState\(false\);\s*const \[showGallery, setShowGallery\] = useState\(false\);\s*const \[notificationsEnabled, setNotificationsEnabled\] = useState[^;]+;\s*const \[eventsData, setEventsData\] = useState[^;]+;\s*const \[missasData, setMissasData\] = useState[^;]+;\s*const \[loadingEvents, setLoadingEvents\] = useState[^;]+;\s*const \[loadingMissas, setLoadingMissas\] = useState[^;]+;/g, 
`const [notificationsEnabled, setNotificationsEnabled] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false);`);

code = code.replace(/useEffect\(\(\) => \{\s*async function fetchEvents\(\) \{[^\}]+\}\s*async function fetchMissas\(\) \{[^\}]+\}\s*if \(showEvents[^\}]+\}\s*if \(showMissas[^\}]+\}\s*\}, \[showEvents, showMissas\]\);/g, '');

code = code.replace(/const handleQuickAccess = \(id: string\) => \{\s*if \(id === 'eventos'\) [^\n]+\s*else if \(id === 'missas'\) [^\n]+\s*else if \(id === 'doacoes'\) [^\n]+\s*else if \(id === 'galeria'\) [^\n]+\s*else if \(id === 'avisos' && onNavigate\) onNavigate\('avisos'\);\s*else if \(id === 'rosario' && onNavigate\) onNavigate\('terco'\);\s*else alert\(`Em breve: \$\{id\}`\);\s*\};/g, 
`const handleQuickAccess = (id: string) => {
    if (onNavigate) {
      if (id === 'rosario') onNavigate('terco');
      else onNavigate(id as any);
    }
  };`);

code = code.replace(/\{showDonations && \(\s*<motion\.div[^>]+>[\s\S]*?<\/motion\.div>\s*\)\}/, '');
code = code.replace(/\{showGallery && \(\s*<motion\.div[^>]+>[\s\S]*?<\/motion\.div>\s*\)\}/, '');
code = code.replace(/\{showEvents && \(\s*<motion\.div[^>]+>[\s\S]*?<\/motion\.div>\s*\)\}/, '');
code = code.replace(/\{showMissas && \(\s*<motion\.div[^>]+>[\s\S]*?<\/motion\.div>\s*\)\}/, '');

fs.writeFileSync('src/pages/Home.tsx', code);
