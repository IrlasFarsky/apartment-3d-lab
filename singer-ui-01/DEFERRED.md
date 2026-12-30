# John F. Singer House · SINGER-06H-GEMINI

Основа: `SINGER-06G-GEMINI` (commit `15390a9e930d94c009c9820585fa17c9dc19667a`).
Статус: `AWAITING_SINGER_06H_APPROVAL`.

| ARCH | Состояние | Результат |
|---|---|---|
| 005 | ЗАКРЫТО (8/8 PASS в 06E-GEMINI) | Наружные контуры и нижние антаблементы всех 5 сандриков сохранены. |
| 006 | ЗАКРЫТО (7/7 PASS в 06D-GEMINI) | Северное слуховое окно `DN` и скат `R08` сохранены без изменений. |
| 007 | ЗАКРЫТО (9/9 PASS в 06F-R3-GEMINI) | Окно `W-1`, розетка `W-Q` и единая ось западного фасада `X = 14,28750 м` сохранены без изменений. |
| 011 | Сохранено из `SINGER-06G-GEMINI` | Карнизы западного (`478` треуг.) и южного (`370` треуг.) эркеров сохранены без изменений. |
| 012 | **OWNER_APPROVED_DESIGN_MODIFICATION** (ожидает приёмки) | Унифицировано декоративное заполнение тимпанов готических сандриков `2-O077` и `2-O129`: эталонная композиция `2-O129` (центральное концентрическое кольцо + фигурное навершие fleur-de-lis) адаптирована и перенесена в центральную часть `2-O077` (`Ø 696 мм`, зазор над нижним карнизом `+95,3 мм`, зазор под внутренним сводом `+352 мм`, симметрия `0,000 мм`). Наружные контуры, размеры окон, материалы и цвета сохранены. Согласованное владельцем проектное изменение, не утверждение исторической идентичности. |

### ARCH-013 — Согласование трёх второстепенных наружных лестниц с рельефом (DEFERRED)
- **Статус:** `DEFERRED` (зафиксировано на этапе `SINGER-WALK-05B`).
- **Суть:** В текущей модели поверхность земли `ground` задана единой горизонтальной плоскостью `Y = -1.26 м` без уклона исторического рельефа. В результате нижние ступени восточной (`+0.3964 м`), западной (`+0.5234 м`) и северной (`+0.8536 м`) наружных лестниц расположены выше максимального игрового шага `0.32 м`. Главная южная лестница (`+0.0916 м` от земли, 6 ступеней по `0.1947 м`) полностью проходима.
- **Решение:** Отложено до этапа моделирования рельефа территории; архитектура не изменялась.

### ARCH-014 — Визуальная ширина внутренних дверных проёмов (DEFERRED)
- **Статус:** `DEFERRED` (зафиксировано по замечанию владельца на этапе `SINGER-WALK-07B`).
- **Суть:** При личном испытании прогулки от первого лица внутренние дверные проёмы визуально кажутся узкими.
- **Решение:** Отложено на отдельный этап оценки; архитектура, размеры коллайдера, скорость ходьбы и FOV (`72°`) не изменялись.

## SINGER-INTERIOR-01A

ARCH-014 отложено владельцем. Диагностика дверей не входит в этап.

## SINGER-INTERIOR-04A

INTERIOR-03D.2 — detailed stair ornament deferred by owner; develop the interior concept first.

## SINGER-INTERIOR-04A-R3

INTERIOR-04A-R4 — systematic elimination of the coincident sill/wall surfaces across all 36 window groups. The sill geometry was retained in R3.
The exact historical vertical profile of the interior window shoulders and the bay ceiling elevation remain unresolved; the exterior hood ornaments are preserved.

## SINGER-INTERIOR-04A-R4

The wall/sill coincidence is corrected in all 36 window groups, including the two adjacent bay sills. Awaiting owner acceptance. Bay ceiling elevation still requires the owner's choice, based on the 93.13 mm geometric clearance and absence of historical internal section.

## SINGER-INTERIOR-04A-R4.1

Level bay ceiling selected by owner; reconstructed lining at +3.9624 m. The 1-O012 inner sill is widened to 2061.2 mm with 40 mm shoulders. Living room point-shadow bias corrected; all 36 sill reconciliations still pass. Awaiting visual acceptance; historical framing depth remains unknown.

## SINGER-INTERIOR-04B

Library rear clear depth: historic plan 5689.6 mm, accepted masonry 5537.2 mm (152.4 mm discrepancy). Finish follows the actual interior partition plane; no arbitrary wall relocation. The 9-foot passage head, 40 mm internal sill shoulders, and gas pendant are design reconstruction. Pending owner acceptance.

## SINGER-INTERIOR-04H — VAULT passage

- DINING-VAULT: 584.2 mm clear opening (raster-derived), 600 mm player cylinder. 15.8 mm nominal deficit; measured centered overlap 7.9 mm, residual movement overlap up to 15.9 mm. Free collisionless traversal FAIL. Quick entry and existing shortcuts work.
- Proposed local squeeze mode with effective width 540 mm; diagnostic centerline check passes at 270 mm radius. Implementation requires owner approval. Do not change aperture or current player physics.
- Sheet 1 graphical cell clear estimate approximately 0.53 × 0.96 m versus retained 0.6096 × 1.0414 m model. No signed dimensions; possible residual around 80 mm per axis. Preserve current architecture pending separate review.

## SINGER-INTERIOR-05A — first-floor concept checkpoint

- INTERIOR-04H (f58c4831b2dda929a5be1a4fc3cf1881365b68c4): basic concept finish of all eight labelled first-floor rooms, grand hall and principal staircase complete. Secondary circulation/service stairs retain base finish; detailed decoration is deferred.
- Owner idea (DEFERRED): consider VAULT as a hidden niche in a later creative stage. This is an author's concept, not a historically documented secret space. No construction, door mechanism or passage is implemented.
- WALK-08B (DEFERRED): narrow VAULT passage solution remains pending. Keep the 584.2 mm opening and existing 600 mm collision diameter/physics; no changes during INTERIOR-05A.

## SINGER-INTERIOR-05D — second-floor concept completion

- All eight historically labelled rooms, principal hall and secondary circulation now carry concept finishes. Detailed joinery, fittings and stair decoration remain deferred.
- Retain signed-vs-model residuals: upper east bedroom depth −127 mm (05C); east bath −152.4 mm width / +76.2 mm depth; sitting room +355.6 mm width, separate 177.8 mm return; service passage +152.4 mm width. Restore historical dimensions only with separate geometry review.
- Preserve the existing service stair opening and stair configuration. Its full connection to the attic and any required guard/clearances remain a separate verification. No change to VAULT/WALK-08B, ARCH-013 or ARCH-014.
- Exterior ornaments/roof visible through panes are retained; their exact historical profiles remain a separate architectural study.

## SINGER-INTERIOR-06 — attic concept
- Original stair geometry and roof retained; actual tread support and landing edge guard added. Low exit requires local automatic ducking; historical access layout remains INFERRED.
- Attic finish, gas lights, interior guard and chimney surface finish are designer reconstruction. Historic chimney routes and undocumented attic layout remain unresolved.
- ARCH-013/014 and VAULT/WALK-08B remain deferred.

## SINGER-BASEMENT-01
- Historical cellar descent authorized and reconstructed locally. Basement internal layout, foundation depth interpretation, lighting and finish are INFERRED. The west cellar openings are graphic estimates adapted to the fixed grade. Exterior hatch is closed and its historical below-grade access remains UNRESOLVED. Reserve stores remain ordinary spaces; secret mechanisms and tunnels deferred.
