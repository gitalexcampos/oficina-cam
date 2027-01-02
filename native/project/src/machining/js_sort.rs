//! Array.prototype.sort as V8 runs it (TimSort of array-sort.tq). The result of
//! any stable sort is the same while the comparison is a total order. The
//! rounded differences of the planners are not one for every mesh, and then
//! only the same questions in the same sequence give the same order.
const GALLOP: usize = 7;

struct Runs<'a, F> {
    work: &'a mut [u32],
    /// The sign of the comparison function: below zero when the first is less.
    compare: F,
    pending: Vec<[usize; 2]>,
    gallop: usize,
}

/// Sorts in place. `compare` returns the number of the JavaScript function.
pub(super) fn sort(work: &mut [u32], compare: impl Fn(u32, u32) -> f64) {
    let size = work.len();
    if size < 2 {
        return;
    }
    let mut runs = Runs {
        work,
        compare,
        pending: Vec::new(),
        gallop: GALLOP,
    };
    let (mut low, mut short, mut odd) = (0, size, 0);
    while short >= 64 {
        odd |= short & 1;
        short >>= 1;
    }
    let shortest = short + odd;
    while low < size {
        let mut count = runs.natural(low, size);
        if count < shortest {
            let forced = shortest.min(size - low);
            runs.insert(low, low + count, low + forced);
            count = forced;
        }
        runs.pending.push([low, count]);
        runs.collapse();
        low += count;
    }
    while runs.pending.len() > 1 {
        let mut n = runs.pending.len() - 2;
        if n > 0 && runs.length(n - 1) < runs.length(n + 1) {
            n -= 1;
        }
        runs.merge(n);
    }
}

impl<F: Fn(u32, u32) -> f64> Runs<'_, F> {
    fn length(&self, n: usize) -> usize {
        self.pending[n][1]
    }

    fn less(&self, a: u32, b: u32) -> bool {
        (self.compare)(a, b) < 0.
    }

    /// The run already in order, reversed when strictly descending.
    fn natural(&mut self, low: usize, high: usize) -> usize {
        if low + 1 == high {
            return 1;
        }
        let down = self.less(self.work[low + 1], self.work[low]);
        let mut end = low + 2;
        while end < high && self.less(self.work[end], self.work[end - 1]) == down {
            end += 1;
        }
        if down {
            self.work[low..end].reverse();
        }
        end - low
    }

    fn insert(&mut self, low: usize, start: usize, high: usize) {
        for at in start..high {
            let pivot = self.work[at];
            let (mut left, mut right) = (low, at);
            while left < right {
                let mid = left + (right - left) / 2;
                if self.less(pivot, self.work[mid]) {
                    right = mid;
                } else {
                    left = mid + 1;
                }
            }
            self.work[left..=at].rotate_right(1);
        }
    }

    fn collapse(&mut self) {
        let holds = |runs: &Self, n: usize| {
            n < 2 || runs.length(n - 2) > runs.length(n - 1) + runs.length(n)
        };
        while self.pending.len() > 1 {
            let mut n = self.pending.len() - 2;
            if !holds(self, n + 1) || !holds(self, n) {
                if self.length(n - 1) < self.length(n + 1) {
                    n -= 1;
                }
            } else if self.length(n) > self.length(n + 1) {
                break;
            }
            self.merge(n);
        }
    }

    /// First place where the key may enter, before its equals.
    fn left_of(&self, row: &[u32], key: u32, hint: usize) -> usize {
        let before = |i: usize| self.less(row[i], key);
        search(row.len(), hint, before(hint), before)
    }

    /// First place where the key may enter, after its equals.
    fn right_of(&self, row: &[u32], key: u32, hint: usize) -> usize {
        let before = |i: usize| !self.less(key, row[i]);
        search(row.len(), hint, before(hint), before)
    }

    fn merge(&mut self, n: usize) {
        let [mut a, mut count_a] = self.pending[n];
        let [b, mut count_b] = self.pending.remove(n + 1);
        self.pending[n][1] = count_a + count_b;
        let skip = self.right_of(&self.work[a..a + count_a], self.work[b], 0);
        a += skip;
        count_a -= skip;
        if count_a == 0 {
            return;
        }
        let last = self.work[a + count_a - 1];
        count_b = self.left_of(&self.work[b..b + count_b], last, count_b - 1);
        if count_b == 0 {
            return;
        }
        if count_a <= count_b {
            self.merge_low(a, count_a, b, count_b);
        } else {
            self.merge_high(a, count_a, b, count_b);
        }
    }

    /// From the first item, with the left run apart.
    fn merge_low(&mut self, a: usize, mut count_a: usize, mut b: usize, mut count_b: usize) {
        let kept = self.work[a..a + count_a].to_vec();
        let (mut to, mut from) = (a, 0);
        self.work[to] = self.work[b];
        (to, b, count_b) = (to + 1, b + 1, count_b - 1);
        // Ends with the right run empty, or with one item of the left one.
        'done: {
            if count_b == 0 || count_a == 1 {
                break 'done;
            }
            loop {
                let (mut wins_a, mut wins_b) = (0, 0);
                while wins_a < self.gallop && wins_b < self.gallop {
                    if self.less(self.work[b], kept[from]) {
                        self.work[to] = self.work[b];
                        (to, b, count_b) = (to + 1, b + 1, count_b - 1);
                        (wins_a, wins_b) = (0, wins_b + 1);
                        if count_b == 0 {
                            break 'done;
                        }
                    } else {
                        self.work[to] = kept[from];
                        (to, from, count_a) = (to + 1, from + 1, count_a - 1);
                        (wins_a, wins_b) = (wins_a + 1, 0);
                        if count_a == 1 {
                            break 'done;
                        }
                    }
                }
                self.gallop += 1;
                loop {
                    self.gallop = (self.gallop - 1).max(1);
                    wins_a = self.right_of(&kept[from..from + count_a], self.work[b], 0);
                    self.work[to..to + wins_a].copy_from_slice(&kept[from..from + wins_a]);
                    (to, from, count_a) = (to + wins_a, from + wins_a, count_a - wins_a);
                    if wins_a > 0 && count_a <= 1 {
                        break 'done;
                    }
                    self.work[to] = self.work[b];
                    (to, b, count_b) = (to + 1, b + 1, count_b - 1);
                    if count_b == 0 {
                        break 'done;
                    }
                    wins_b = self.left_of(&self.work[b..b + count_b], kept[from], 0);
                    self.work.copy_within(b..b + wins_b, to);
                    (to, b, count_b) = (to + wins_b, b + wins_b, count_b - wins_b);
                    if count_b == 0 {
                        break 'done;
                    }
                    self.work[to] = kept[from];
                    (to, from, count_a) = (to + 1, from + 1, count_a - 1);
                    if count_a == 1 {
                        break 'done;
                    }
                    if wins_a < GALLOP && wins_b < GALLOP {
                        break;
                    }
                }
                self.gallop += 1;
            }
        }
        self.work.copy_within(b..b + count_b, to);
        to += count_b;
        self.work[to..to + count_a].copy_from_slice(&kept[from..from + count_a]);
    }

    /// From the last item, with the right run apart.
    fn merge_high(&mut self, a: usize, mut count_a: usize, b: usize, mut count_b: usize) {
        let kept = self.work[b..b + count_b].to_vec();
        // The free places are always the `count_a + count_b` from `a`.
        self.work[b + count_b - 1] = self.work[a + count_a - 1];
        count_a -= 1;
        'done: {
            if count_a == 0 || count_b == 1 {
                break 'done;
            }
            loop {
                let (mut wins_a, mut wins_b) = (0, 0);
                while wins_a < self.gallop && wins_b < self.gallop {
                    let to = a + count_a + count_b - 1;
                    if self.less(kept[count_b - 1], self.work[a + count_a - 1]) {
                        self.work[to] = self.work[a + count_a - 1];
                        count_a -= 1;
                        (wins_a, wins_b) = (wins_a + 1, 0);
                        if count_a == 0 {
                            break 'done;
                        }
                    } else {
                        self.work[to] = kept[count_b - 1];
                        count_b -= 1;
                        (wins_a, wins_b) = (0, wins_b + 1);
                        if count_b == 1 {
                            break 'done;
                        }
                    }
                }
                self.gallop += 1;
                loop {
                    self.gallop = (self.gallop - 1).max(1);
                    let row = &self.work[a..a + count_a];
                    let stay = self.right_of(row, kept[count_b - 1], count_a - 1);
                    wins_a = count_a - stay;
                    self.work
                        .copy_within(a + stay..a + count_a, a + stay + count_b);
                    count_a = stay;
                    if count_a == 0 {
                        break 'done;
                    }
                    self.work[a + count_a + count_b - 1] = kept[count_b - 1];
                    count_b -= 1;
                    if count_b == 1 {
                        break 'done;
                    }
                    let key = self.work[a + count_a - 1];
                    let stay = self.left_of(&kept[..count_b], key, count_b - 1);
                    wins_b = count_b - stay;
                    self.work[a + count_a + stay..a + count_a + count_b]
                        .copy_from_slice(&kept[stay..count_b]);
                    count_b = stay;
                    if wins_b > 0 && count_b <= 1 {
                        break 'done;
                    }
                    self.work[a + count_a + count_b - 1] = self.work[a + count_a - 1];
                    count_a -= 1;
                    if count_a == 0 {
                        break 'done;
                    }
                    if wins_a < GALLOP && wins_b < GALLOP {
                        break;
                    }
                }
                self.gallop += 1;
            }
        }
        // One item of the right run goes before what is left of the other.
        self.work.copy_within(a..a + count_a, a + count_b);
        self.work[a..a + count_b].copy_from_slice(&kept[..count_b]);
    }
}

/// How many items come before the key, from a hint: steps of 1, 3, 7 and so on,
/// and a binary search inside the last one.
fn search(size: usize, hint: usize, after: bool, before: impl Fn(usize) -> bool) -> usize {
    let (mut last, mut step) = (0, 1);
    let most = if after { size - hint } else { hint + 1 };
    while step < most {
        let at = if after { hint + step } else { hint - step };
        if before(at) != after {
            break;
        }
        last = step;
        step = 2 * step + 1;
    }
    step = step.min(most);
    let (mut low, mut high) = if after {
        (hint + last + 1, hint + step)
    } else {
        (hint + 1 - step, hint - last)
    };
    while low < high {
        let mid = low + (high - low) / 2;
        if before(mid) {
            low = mid + 1;
        } else {
            high = mid;
        }
    }
    high
}

#[cfg(test)]
mod tests {
    use super::sort;

    /// Digests of Array.prototype.sort on the same keys: ascending, descending,
    /// equal and random blocks. Only the first comparison is a total order.
    const EXPECTED: [(u32, [u32; 3]); 9] = [
        (1, [84696351, 84696351, 84696351]),
        (2, [276207162, 276207162, 276207162]),
        (9, [2211477539, 2211477539, 3644120435]),
        (63, [1555569332, 958272260, 1157811004]),
        (64, [3778086203, 76046845, 4252175809]),
        (65, [1093077655, 1465674167, 2530639903]),
        (200, [1837799223, 1721929397, 2776672329]),
        (1000, [4064950701, 904330479, 265759767]),
        (4097, [713791355, 2033259345, 360179621]),
    ];

    fn keys(size: u32) -> Vec<f64> {
        let mut state = size;
        let mut next = || {
            state = state.wrapping_mul(1_664_525).wrapping_add(1_013_904_223);
            state >> 16
        };
        let (mut block, mut kind, mut base) = (0, 0, 0);
        let mut keys = Vec::new();
        for i in 0..size {
            if block == 0 {
                block = 1 + next() % (size / 3 + 1);
                kind = next() % 4;
                base = next() % 500;
            }
            block -= 1;
            keys.push(f64::from(match kind {
                0 => next() % 97,
                1 => base + i,
                2 => base + size - i,
                _ => base,
            }));
        }
        keys
    }

    #[test]
    fn the_order_is_the_one_of_v8_without_a_total_order_too() {
        for (size, expected) in EXPECTED {
            let keys = keys(size);
            let gap = |a: u32, b: u32| keys[a as usize] - keys[b as usize];
            let odd = |a: u32, b: u32| f64::from((a * 31 + b * 17) % 5) - 2. + gap(a, b) / 8.;
            let digest = |compare: &dyn Fn(u32, u32) -> f64| {
                let mut ids: Vec<u32> = (0..size).collect();
                sort(&mut ids, compare);
                let step = |h: u32, v: &u32| (h ^ v).wrapping_mul(16_777_619);
                ids.iter().fold(2_166_136_261, step)
            };
            let thirds = |a, b| (gap(a, b) / 3.).trunc();
            assert_eq!(
                [digest(&gap), digest(&thirds), digest(&odd)],
                expected,
                "{size}"
            );
        }
    }
}
