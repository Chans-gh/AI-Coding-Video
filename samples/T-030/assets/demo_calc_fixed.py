def calc_avg_price(orders):
    total_amt = sum(o["price"] * o["qty"] for o in orders)
    total_qty = sum(o["qty"] for o in orders)
    if total_qty == 0:
        return 0.0
    return round(total_amt / total_qty, 2)


if __name__ == "__main__":
    cases = [
        ("normal", [{"price": 120, "qty": 2}, {"price": 80, "qty": 3}], 96.0),
        ("single", [{"price": 50, "qty": 1}], 50.0),
        ("empty", [], 0.0),
        ("zero_qty", [{"price": 99, "qty": 0}], 0.0),
    ]
    for name, rows, expect in cases:
        got = calc_avg_price(rows)
        assert got == expect, f"{name}: {got} != {expect}"
        print(f"PASS {name}: avg={got}")
    print("ALL 4/4 TESTS PASSED")
