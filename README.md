# Jídelníček na hubnutí

Jednoduchá webová aplikace na týdenní jídelníčky. Funguje v mobilu i v počítači, jde nainstalovat na plochu a funguje i bez internetu.

- **Jídelníček**: 3 týdny, 5 jídel denně, gramy, kalorie a makra. Gramy i potraviny jdou měnit.
- **Nákup**: nákupní seznam na týden pro dva, seřazený podle oddělení, s odškrtáváním.
- **Postup**: zápis vážení, graf s plánem, mezicíle po 10 kg a odhad, kdy je dosáhneš.
- **Recepty**: krátký postup ke každému jídlu.
- **Profil**: výpočet denních kalorií a bílkovin.

Osobní údaje (profil, váha, úpravy) zůstávají **jen v tvém počítači**: v prohlížeči a v Chromu či Edge i v souboru, který si vybereš (např. `moje-data.json`). Nikam se neodesílají.

## Spuštění u sebe

```
python -m http.server 8000
```
Pak otevři http://localhost:8000.

## Úpravy jídelníčků
Potraviny, týdny a recepty jsou v souboru `data.js`. Hodnoty potravin na 100 g jsou orientační průměry z nutričních tabulek.
