PORTS ?= 5173 4173

.PHONY: help install dev build preview stop restart clean

help:
	@echo "Comandos disponiveis:"
	@echo "  make install   Instala dependencias"
	@echo "  make dev       Inicia o servidor de desenvolvimento"
	@echo "  make build     Gera a versao de producao"
	@echo "  make preview   Pre-visualiza a versao gerada"
	@echo "  make stop      Fecha processos nas portas do projeto"
	@echo "  make restart   Fecha portas e reinicia o servidor"
	@echo "  make clean     Remove a pasta dist"

install:
	npm install

dev:
	npm run dev

build:
	npm run build

preview:
	npm run preview

stop:
	@for port in $(PORTS); do \
		pids=$$(lsof -ti tcp:$$port 2>/dev/null); \
		if [ -n "$$pids" ]; then \
			echo "Fechando porta $$port: $$pids"; \
			kill -9 $$pids; \
		else \
			echo "Porta $$port livre"; \
		fi; \
	done

restart: stop
	npm run dev

clean:
	rm -rf dist
