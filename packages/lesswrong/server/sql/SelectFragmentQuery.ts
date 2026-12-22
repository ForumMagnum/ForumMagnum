import SelectQuery from "./SelectQuery";
import type { PrefixGenerator } from "./ProjectionContext";
import type { ParsedSqlFragment } from "./SqlFragment";

/**
 * `SelectFragmentQuery` is the main external interface for running select
 * queries that make use of custom SQL resolvers (which allow arbitrary joins).
 * This is used, for instance, by `default_resolvers.ts`.
 *
 * The object(s) returned by the compiled SQL will contain all of the fields of
 * the `DbX` type, plus all of the schema fields that define a SQL resolver and
 * are present in the specified fragment.
 *
 * A field with a SQL resolver that returns no value (for instance, if it uses
 * a LEFT JOIN and no matching object is found) can be distinguished from a
 * field with no SQL resolver as the former will be `null` and the latter will
 * be `undefined`. Fields with no SQL resolver are filled in afterwards by GraphQL
 * (see `getFields` in `initGraphQL.ts`).
 */
class SelectFragmentQuery<
  N extends CollectionNameString = CollectionNameString
> extends SelectQuery<ObjectsByCollectionName[N]> {
  private projectionArgs: unknown[];

  constructor(
    /** The SQL fragment to use */
    private sqlFragment: ParsedSqlFragment,
    /** The current user, of null if logged out */
    currentUser: DbUser | null,
    /** Dictionary of arguments to pass to custom resolvers */
    resolverArgs?: Record<string, unknown> | null,
    /** An optional mongo-style selector to build a WHERE clause */
    selector?: string | MongoSelector<ObjectsByCollectionName[N]>,
    /**
     * Synthetic fields to add to the projection (see docs for `addFields`
     * in `SelectQuery`). This only exists for legacy reasons and you should
     * strongly prefer adding SQL resolvers to the schema instead of adding
     * synthetic fields here.
     */
    syntheticFields?: Partial<Record<keyof ObjectsByCollectionName[N], MongoSelector<ObjectsByCollectionName[N]>>>,
    /** Option to pass to the underlying `SelectQuery` */
    options?: MongoFindOptions<ObjectsByCollectionName[N]>,
    /**
     * Generator for table prefixes. This argument mainly exists to facilitate
     * unit tests and the default value should generally be used for real-world
     * queries.
     */
    prefixGenerator?: PrefixGenerator,
  ) {
    const projection = sqlFragment.buildProjection<N>(
      currentUser,
      resolverArgs,
      prefixGenerator,
    );
    const table = projection.getCollection().getTable();
    super(table, selector, options, {
      deferInit: true,
      primaryPrefix: projection.getPrimaryPrefix(),
    });

    const {addFields} = this.disambiguateSyntheticFields(syntheticFields, {});
    const syntheticProjection = addFields
      ? this.getSyntheticFields(addFields)
      : [];

    const {
      projection: projectionSql,
      table: tableSql,
      prefix,
      joins,
      args,
    } = projection.compileQueryParts();
    this.atoms.push("SELECT");
    this.atoms.push(projectionSql);
    this.atoms = this.atoms.concat(syntheticProjection);
    this.atoms.push("FROM");
    this.atoms.push(tableSql);
    this.atoms.push(`"${prefix}"`);
    this.atoms.push(joins);
    this.projectionArgs = args;

    this.initSelector(selector, options);
  }

  private getCommentLine() {
    if (this.sqlComment) {
      return `-- ${this.sqlComment} (fragment ${this.sqlFragment.name})\n`;
    } else {
      return `-- Fragment ${this.sqlFragment.name}\n`;
    }
  }

  compile() {
    const {sql, args} = super.compile(this.projectionArgs.length);
    return {
      sql: this.getCommentLine() + sql,
      args: [...this.projectionArgs, ...args],
    };
  }
}

export default SelectFragmentQuery;
