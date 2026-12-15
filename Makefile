# Makefile do ARA 491 Receituário — receitas locais em TypeScript.
# Node 22+ com type stripping nativo: sem build, sem dependências.

.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara491 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara491 demo

grafico:
	./bin/ara491 grafico > assets/grafico.svg

serve:
	./bin/ara491 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara491 grafico > /tmp/ara491-grafico-check.svg
	diff assets/grafico.svg /tmp/ara491-grafico-check.svg
	./bin/ara491 demo > /dev/null
	./bin/ara491 scan exemplo > /dev/null

clean:
	rm -rf node_modules dist
