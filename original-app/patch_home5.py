import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

code = re.sub(r'<div className="mt-8 relative z-10 flex items-center justify-between">[\s\S]*?</div>\s*</div>', '</div>', code)

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
