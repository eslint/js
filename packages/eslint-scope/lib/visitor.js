/*
  Copyright (C) 2014 Yusuke Suzuki <utatane.tea@gmail.com>

  Redistribution and use in source and binary forms, with or without
  modification, are permitted provided that the following conditions are met:

    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above copyright
      notice, this list of conditions and the following disclaimer in the
      documentation and/or other materials provided with the distribution.

  THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
  AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
  IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
  ARE DISCLAIMED. IN NO EVENT SHALL <COPYRIGHT HOLDER> BE LIABLE FOR ANY
  DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
  (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
  LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
  ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
  (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF
  THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
*/

/*
 * Recursive AST visitor, internalized from esrecurse 4.3.0
 * (https://github.com/estools/esrecurse).
 */

import estraverse from "estraverse";

const { Syntax, VisitorKeys } = estraverse;

/**
 * Checks whether a value is an AST node.
 * @param {any} node The value to check.
 * @returns {boolean} `true` if the value is an AST node.
 */
function isNode(node) {
	if (node === null || node === void 0) {
		return false;
	}
	return typeof node === "object" && typeof node.type === "string";
}

/**
 * Checks whether a child key holds the properties of an object literal or pattern.
 * @param {string} nodeType The type of the parent node.
 * @param {string} key The child key.
 * @returns {boolean} `true` if the key holds properties.
 */
function isProperty(nodeType, key) {
	return (
		(nodeType === Syntax.ObjectExpression ||
			nodeType === Syntax.ObjectPattern) &&
		key === "properties"
	);
}

/**
 * A visitor that recursively traverses an AST.
 */
class Visitor {
	/**
	 * Creates a new instance.
	 * @param {Object|null} [visitor] The object that holds the node handlers. Defaults to the instance itself.
	 * @param {Object} [options] The options.
	 * @param {Object} [options.childVisitorKeys] Additional visitor keys by node type.
	 * @param {"iteration"|Function} [options.fallback] How to find the child keys of unknown nodes.
	 * @param {Visitor} [keysSource] A visitor whose visitor keys and fallback to reuse instead of building them from `options`.
	 */
	constructor(visitor, options, keysSource) {
		this.__visitor = visitor || this;

		if (keysSource) {
			this.__childVisitorKeys = keysSource.__childVisitorKeys;
			this.__fallback = keysSource.__fallback;
			return;
		}

		const { childVisitorKeys, fallback } = options || {};

		this.__childVisitorKeys = childVisitorKeys
			? Object.assign({}, VisitorKeys, childVisitorKeys)
			: VisitorKeys;

		if (fallback === "iteration") {
			this.__fallback = Object.keys;
		} else if (typeof fallback === "function") {
			this.__fallback = fallback;
		}
	}

	/**
	 * Visits the children of a node. Call it from a node handler to
	 * continue with the default traversal.
	 * @param {Object|null|undefined} node The node.
	 * @returns {void}
	 * @throws {Error} When the node type is unknown and there is no fallback.
	 */
	visitChildren(node) {
		if (node === null || node === void 0) {
			return;
		}

		const type = node.type || Syntax.Property;
		let children = this.__childVisitorKeys[type];

		if (!children) {
			if (this.__fallback) {
				children = this.__fallback(node);
			} else {
				throw new Error(`Unknown node type ${type}.`);
			}
		}

		for (let i = 0, iz = children.length; i < iz; ++i) {
			const child = node[children[i]];

			if (child) {
				if (Array.isArray(child)) {
					for (let j = 0, jz = child.length; j < jz; ++j) {
						if (child[j]) {
							if (
								isNode(child[j]) ||
								isProperty(type, children[i])
							) {
								this.visit(child[j]);
							}
						}
					}
				} else if (isNode(child)) {
					this.visit(child);
				}
			}
		}
	}

	/**
	 * Dispatches a node to its handler, or visits its children when there is none.
	 * @param {Object|null|undefined} node The node.
	 * @returns {void}
	 */
	visit(node) {
		if (node === null || node === void 0) {
			return;
		}

		const type = node.type || Syntax.Property;

		if (this.__visitor[type]) {
			this.__visitor[type].call(this, node);
			return;
		}
		this.visitChildren(node);
	}
}

export default Visitor;
