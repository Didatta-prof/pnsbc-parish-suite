import re

with open('src/pages/Home.tsx', 'r') as f:
    code = f.read()

# Fix stray div
code = code.replace("        </header>\n\n        </div>\n      </div>", "        </header>\n      </div>")

with open('src/pages/Home.tsx', 'w') as f:
    f.write(code)
