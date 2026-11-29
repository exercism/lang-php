import {Completion} from "@codemirror/autocomplete"

function list(names: string, type: string): Completion[] {
  return names.split(/\s+/).filter(n => n).map(label => ({label, type}))
}

const keywords = list(`
  abstract and as break case catch class clone const continue declare default do echo else elseif
  enum extends final finally fn for foreach function global goto if implements include include_once
  instanceof insteadof interface match namespace new or print private protected public readonly
  require require_once return static switch throw trait try use var while xor yield
  self parent true false null
`, "keyword")

const types = list(`
  int float string bool array callable iterable object mixed void never
`, "type")

// Language constructs that look like function calls.
const constructs = list(`isset empty unset list array die exit`, "function")

// The functions that PHP solutions use most often: strings, arrays, maths,
// types, regular expressions and dates.
const functions = list(`
  strlen str_split strrev strtolower strtoupper ucfirst lcfirst ucwords str_repeat str_pad
  str_replace str_ireplace str_contains str_starts_with str_ends_with str_word_count substr
  substr_count strpos stripos strrpos strstr strtr strcmp strcasecmp strncmp levenshtein
  similar_text trim ltrim rtrim explode implode join sprintf printf vsprintf number_format
  wordwrap nl2br htmlspecialchars ord chr bin2hex dechex hexdec bindec decbin octdec decoct
  base_convert mb_strlen mb_substr mb_strtolower mb_strtoupper mb_str_split mb_str_pad
  mb_convert_case ctype_digit ctype_alpha ctype_alnum ctype_upper ctype_lower ctype_space
  ctype_punct preg_match preg_match_all preg_replace preg_replace_callback preg_split preg_quote
  count array_map array_filter array_reduce array_walk array_sum array_product array_keys
  array_values array_merge array_combine array_flip array_slice array_splice array_search
  in_array array_key_exists array_key_first array_key_last array_unique array_reverse array_fill
  array_fill_keys array_pad array_push array_pop array_shift array_unshift array_count_values
  array_diff array_diff_key array_intersect array_intersect_key array_chunk array_column
  array_rand array_is_list array_find array_any array_all range compact extract sort rsort
  usort uasort uksort ksort krsort asort arsort shuffle iterator_to_array min max abs floor
  ceil round intdiv fmod pow sqrt log exp pi random_int rand mt_rand intval floatval strval
  boolval settype gettype get_debug_type is_int is_float is_string is_bool is_array
  is_numeric is_null is_callable is_object is_iterable var_dump print_r var_export
  json_encode json_decode serialize unserialize function_exists method_exists
  property_exists class_exists get_class get_object_vars call_user_func
  call_user_func_array func_get_args spl_object_id uniqid str_shuffle time date mktime
  strtotime checkdate microtime hrtime
`, "function")

const classes = list(`
  Exception ErrorException Error TypeError ValueError ArgumentCountError ArithmeticError
  DivisionByZeroError InvalidArgumentException LogicException RuntimeException
  DomainException LengthException OutOfRangeException OutOfBoundsException RangeException
  UnexpectedValueException OverflowException UnderflowException BadFunctionCallException
  BadMethodCallException DateTime DateTimeImmutable DateInterval DatePeriod DateTimeZone
  ArrayObject ArrayIterator SplStack SplQueue SplObjectStorage SplFixedArray
  SplPriorityQueue SplMinHeap SplMaxHeap SplDoublyLinkedList Generator Closure stdClass
  WeakMap
`, "class")

const interfaces = list(`
  Throwable DateTimeInterface Iterator IteratorAggregate Traversable Countable ArrayAccess
  Stringable JsonSerializable UnitEnum BackedEnum
`, "interface")

const constants = list(`
  PHP_EOL PHP_INT_MAX PHP_INT_MIN PHP_INT_SIZE PHP_FLOAT_EPSILON PHP_FLOAT_MAX PHP_FLOAT_MIN
  PHP_VERSION M_PI M_E M_SQRT2 INF NAN E_ALL SORT_REGULAR SORT_NUMERIC SORT_STRING SORT_FLAG_CASE
  COUNT_RECURSIVE ARRAY_FILTER_USE_KEY ARRAY_FILTER_USE_BOTH STR_PAD_LEFT STR_PAD_RIGHT
  STR_PAD_BOTH PREG_SPLIT_NO_EMPTY PREG_SPLIT_DELIM_CAPTURE PREG_SET_ORDER PREG_PATTERN_ORDER
  JSON_PRETTY_PRINT JSON_THROW_ON_ERROR MB_CASE_TITLE PHP_ROUND_HALF_UP PHP_ROUND_HALF_DOWN
  PHP_ROUND_HALF_EVEN
`, "constant")

/// Keywords, types and the most common built-in functions, classes,
/// interfaces and constants. These are offered outside strings and
/// comments, in places where a bare name can appear.
export const builtins: readonly Completion[] =
  keywords.concat(types, constructs, functions, classes, interfaces, constants)

/// PHP's superglobal variables. They are visible in every scope.
export const superglobals: readonly Completion[] = list(`
  $GLOBALS $_SERVER $_GET $_POST $_FILES $_COOKIE $_SESSION $_REQUEST $_ENV
`, "variable")
