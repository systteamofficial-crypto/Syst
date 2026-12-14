Módulo 08.1 — correção pontual

- Só a guirlanda esquerda fica fixa no espaço do hero. Sem parallax, oscilação ou variação de foco por cursor/scroll.
- DOF: textura soft (sigma 2.5 no processamento original), misturada com a nítida a 48% no WebGL; fallback usa textura soft.
- Fallback CSS: flutuação da estrela, taça/líquido sincronizados, fita e fundo. Respeita prefers-reduced-motion.
- Calendário, texturas originais, atmosfera e demais efeitos do M08 preservados.
- Para diagnóstico, consulte SystSeasonalStatus() no console ou Seasonal Lab. Remova seasonal-preview.html antes do deploy.
