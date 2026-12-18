import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

# Imports
code = code.replace("import { Bell, Church, Calendar, Circle, HeartHandshake, Users, BookOpen, X, BellRing, Image as ImageIcon, Loader2, ChevronRight, ChevronLeft } from 'lucide-react';",
                    "import { Bell, Church, Calendar, Circle, HeartHandshake, Users, BookOpen, X, BellRing, Image as ImageIcon, Loader2, ChevronRight, ChevronLeft, Youtube, User } from 'lucide-react';")

# Quick access
code = code.replace("const quickAccess = [",
"""const quickAccess = [
  { icon: Youtube, label: 'Lives', id: 'sermoes', color: 'bg-stone-100 text-stone-700' },""")

# Header Profile button
header = """        <header className="flex justify-between items-start relative z-10">
          <div>
            <p className="text-sm font-medium text-white/80 uppercase tracking-widest mb-1">Paróquia</p>
            <h1 className="text-2xl font-black leading-tight">Nossa Senhora do<br />Bom Conselho</h1>
            <p className="text-xs text-white/70 mt-2 font-medium">Princesa Isabel - PB</p>
          </div>
          <button 
            onClick={() => onNavigate && onNavigate('perfil')}
            className="w-12 h-12 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm border border-white/30 shadow-inner hover:bg-white/30 transition-colors"
          >
            <User size={24} className="text-white" />
          </button>
        </header>"""

code = re.sub(r'<header className="flex justify-between items-start relative z-10">[\s\S]*?</header>', header, code)

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
