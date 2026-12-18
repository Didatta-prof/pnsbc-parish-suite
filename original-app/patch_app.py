import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

imports = """
import { Missas } from './pages/Missas';
import { Eventos } from './pages/Eventos';
import { Donations } from './pages/Donations';
import { Gallery } from './pages/Gallery';
import { Catequese } from './pages/Catequese';
"""

code = code.replace("import { Onboarding } from './pages/Onboarding';", "import { Onboarding } from './pages/Onboarding';\n" + imports)

screens = """
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'missas' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Missas onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'eventos' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Eventos onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'doacoes' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Donations onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'galeria' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Gallery onBack={() => setCurrentTab('inicio')} />
          </div>
          <div className={`absolute inset-0 overflow-y-auto bg-background transition-opacity duration-200 ${currentTab === 'catequese' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'}`}>
            <Catequese onBack={() => setCurrentTab('inicio')} />
          </div>
"""

code = code.replace("</Profile onBack={() => setCurrentTab('inicio')} />\n          </div>", "</Profile onBack={() => setCurrentTab('inicio')} />\n          </div>\n" + screens)

with open('src/App.tsx', 'w') as f:
    f.write(code)
