# Jídelníček na hubnutí

Jednoduchá webová aplikace na týdenní jídelníčky. Funguje v mobilu i v počítači, jde nainstalovat na plochu a funguje i bez internetu.

- **Jídelníček**: 3 týdny, 5 jídel denně, gramy, kalorie a makra. Gramy i potraviny jdou měnit.
- **Nákup**: nákupní seznam na týden pro dva, seřazený podle oddělení, s odškrtáváním.
- **Váha**: zápis vážení, graf a kolik zbývá do cíle.
- **Recepty**: krátký postup ke každému jídlu.
- **Profil**: výpočet denních kalorií a bílkovin.

Osobní údaje (profil, váha, úpravy) se ukládají **jen v prohlížeči daného zařízení** a nikam se neodesílají.

## Spuštění u sebe

```
python -m http.server 8000
```
Pak otevři http://localhost:8000.

## Úpravy jídelníčků
Potraviny, týdny a recepty jsou v souboru `data.js`. Hodnoty potravin na 100 g jsou orientační průměry z nutričních tabulek.
