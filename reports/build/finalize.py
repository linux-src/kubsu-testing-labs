"""Обновить содержание (поле TOC) в .docx через LibreOffice и выгрузить PDF.
Запуск: python3 finalize.py ../Лаб_01.docx [...]"""
import subprocess
import sys
import time
from pathlib import Path

import uno
from com.sun.star.beans import PropertyValue


def prop(name, value):
    p = PropertyValue()
    p.Name, p.Value = name, value
    return p


port = 2002
office = subprocess.Popen(["soffice", "--headless", "--invisible", "--norestore",
                           f"--accept=socket,host=127.0.0.1,port={port};urp;"])
ctx = None
local = uno.getComponentContext()
resolver = local.ServiceManager.createInstanceWithContext("com.sun.star.bridge.UnoUrlResolver", local)
for _ in range(60):
    try:
        ctx = resolver.resolve(f"uno:socket,host=127.0.0.1,port={port};urp;StarOffice.ComponentContext")
        break
    except Exception:
        time.sleep(0.5)
desktop = ctx.ServiceManager.createInstanceWithContext("com.sun.star.frame.Desktop", ctx)

try:
    for arg in sys.argv[1:]:
        path = Path(arg).resolve()
        doc = desktop.loadComponentFromURL(path.as_uri(), "_blank", 0, (prop("Hidden", True),))
        # два прохода: после первого содержание занимает своё место и номера страниц сдвигаются
        for _ in range(2):
            idx = doc.getDocumentIndexes()
            for i in range(idx.getCount()):
                idx.getByIndex(i).update()
            doc.refresh()
        doc.storeToURL(path.as_uri(), (prop("FilterName", "MS Word 2007 XML"),))
        doc.storeToURL(path.with_suffix(".pdf").as_uri(), (prop("FilterName", "writer_pdf_Export"),))
        doc.close(True)
        print("ok", path.name)
finally:
    try:
        desktop.terminate()
    except Exception:
        pass
    office.wait(timeout=30)
