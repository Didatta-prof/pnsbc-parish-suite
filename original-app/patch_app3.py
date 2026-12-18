import re

with open('src/App.tsx', 'r') as f:
    code = f.read()

code = code.replace("import { BottomNav } from './components/BottomNav';\n", "")
code = code.replace('<BottomNav currentTab={currentTab} setCurrentTab={setCurrentTab} />', '')
code = code.replace('pb-[80px]', '')

with open('src/App.tsx', 'w') as f:
    f.write(code)
