const fs = require('fs');
let code = fs.readFileSync('src/pages/Gallery.tsx', 'utf8');

code = code.replace(/<motion\.div\s*initial=\{\{ opacity: 0, y: '100%' \}\}[\s\S]*?className="fixed inset-0 bg-background z-50 flex flex-col"\s*>/, '<div className="pb-32 min-h-screen bg-background flex flex-col">');

code = code.replace(/<\/motion\.div>(?=[^>]*$)/, '</div>');

code = code.replace(/<header className="px-6 pt-12 pb-4 flex justify-between items-center bg-white shadow-sm z-10">[\s\S]*?<\/header>/,
`      <header className="pt-12 pb-4 px-6 bg-white sticky top-0 z-10 shadow-sm flex-shrink-0">
        <div className="relative flex items-center justify-center h-10 w-full">
          {onBack && (
            <button onClick={onBack} className="absolute left-0 flex items-center gap-1 pl-2 pr-4 py-2 rounded-full text-white bg-primary hover:bg-primary-dark active:scale-95 transition-transform shadow-md z-10">
              <ChevronLeft size={20} />
              <span className="font-bold text-sm">Voltar</span>
            </button>
          )}
          <h1 className="text-2xl font-black text-gray-900 text-center w-full">{activeFolder ? mockFolders.find(f => f.id === activeFolder)?.name : 'Galeria'}</h1>
        </div>
      </header>`);

fs.writeFileSync('src/pages/Gallery.tsx', code);
