fn main() {
    let input = std::io::read_to_string(std::io::stdin()).unwrap();
    print!("{}", f1_tools::replay(&input));
}
