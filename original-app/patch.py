import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

# Replace states
code = re.sub(r'const \[showMissas, setShowMissas\].*?const \[loadingMissas, setLoadingMissas\] = useState\(false\);',
              r"const [notificationsEnabled, setNotificationsEnabled] = useState(typeof window !== 'undefined' && 'Notification' in window ? Notification.permission === 'granted' : false);",
              code, flags=re.DOTALL)

# Remove useEffect
code = re.sub(r'useEffect\(\(\) => \{[\s\S]*?\}, \[showEvents, showMissas\]\);', '', code)

# Replace handleQuickAccess
code = re.sub(r'const handleQuickAccess = \(id: string\) => \{[\s\S]*?else alert\(`Em breve: \$\{id\}`\);\s*\};',
              r"""const handleQuickAccess = (id: string) => {
    if (onNavigate) {
      if (id === 'rosario') onNavigate('terco');
      else onNavigate(id as any);
    }
  };""", code)

# Remove modals
code = re.sub(r'\{showDonations && \([\s\S]*?<Donations[\s\S]*?<\/motion\.div>\s*\)\}', '', code)
code = re.sub(r'\{showGallery && \([\s\S]*?<Gallery[\s\S]*?<\/motion\.div>\s*\)\}', '', code)
code = re.sub(r'\{showEvents && \([\s\S]*?Eventos[\s\S]*?<\/motion\.div>\s*\)\}', '', code)
code = re.sub(r'\{showMissas && \([\s\S]*?Missas[\s\S]*?<\/motion\.div>\s*\)\}', '', code)
code = re.sub(r'import \{ Donations \} from \'\./Donations\';\nimport \{ Gallery \} from \'\./Gallery\';\n', '', code)

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)

