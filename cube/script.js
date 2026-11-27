const SPEED = 15;
let moveLimit = 25;

function randomInt(max) {
    return Math.floor(Math.random() * max);
}

class Cubie {
    constructor(x, y, z, idx) {
        this.idx = idx;
        this.update(x, y, z);
        this.highlight = false;
        this.faces = [];
        this.faces[0] = new Face(createVector(0, 0, -1), color(0, 0, 255));
        this.faces[1] = new Face(createVector(0, 0, 1), color(0, 255, 0));
        this.faces[2] = new Face(createVector(0, 1, 0), color(255, 255, 255));
        this.faces[3] = new Face(createVector(0, -1, 0), color(255, 255, 0));
        this.faces[4] = new Face(createVector(1, 0, 0), color(255, 150, 0));
        this.faces[5] = new Face(createVector(-1, 0, 0), color(255, 0, 0));
    }

    update(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.m = new p5.Matrix();
        this.m.translate([x, y, z]);

    }

    turnFacesZ(dir) {
        this.faces.forEach(f => {
            f.turnZ(dir * HALF_PI);
        });
    }

    turnFacesY(dir) {
        this.faces.forEach(f => {
            f.turnY(dir * HALF_PI);
        });
    }

    turnFacesX(dir) {
        this.faces.forEach(f => {
            f.turnX(dir * HALF_PI);
        });
    }

    draw() {
        noFill();
        stroke(0);
        strokeWeight(2);
        smooth();
        push();
        let idx = 0;
        let mat4 = this.m.mat4;
        applyMatrix(
            mat4[idx++], mat4[idx++], mat4[idx++], mat4[idx++],
            mat4[idx++], mat4[idx++], mat4[idx++], mat4[idx++],
            mat4[idx++], mat4[idx++], mat4[idx++], mat4[idx++],
            mat4[idx++], mat4[idx++], mat4[idx++], mat4[idx++]
        );
        box(1);

        this.faces.forEach(f => {
            f.draw();
        });
        pop();

    }

    drawIdx() {
        push();
        translate(0, 0, 1);
        fill(0);
        text(this.idx, 0, 0);
        pop();
    }

}

class Face {

    constructor(normal, color) {
        this.normal = normal;
        this.color = color;
    }

    turnZ(angle) {
        this.normal = createVector(
            round(this.normal.x * cos(angle) - this.normal.y * sin(angle)),
            round(this.normal.x * sin(angle) + this.normal.y * cos(angle)),
            round(this.normal.z));
    }

    turnY(angle) {
        this.normal = createVector(
            round(this.normal.x * cos(angle) - this.normal.z * sin(angle)),
            round(this.normal.y),
            round(this.normal.x * sin(angle) + this.normal.z * cos(angle)));

    }

    turnX(angle) {
        this.normal = createVector(
            round(this.normal.x),
            round(this.normal.y * cos(angle) - this.normal.z * sin(angle)),
            round(this.normal.y * sin(angle) + this.normal.z * cos(angle))
        );
    }
    draw() {
        push();
        fill(this.color);
        noStroke();
        translate(this.normal.x / 2, this.normal.y / 2, this.normal.z / 2);
        if (abs(this.normal.x) > 0) {
            rotateY(HALF_PI);
        } else if (abs(this.normal.y) > 0) {
            rotateX(HALF_PI);
        }

        // Create a more detailed square using vertices
        beginShape();
        vertex(-0.5, -0.5);
        vertex(0.5, -0.5);
        vertex(0.5, 0.5);
        vertex(-0.5, 0.5);
        endShape(CLOSE);

        pop();
    }



}

class Move {
    constructor(x, y, z, dir) {
        this.x = x;
        this.y = y;
        this.z = z;
        this.dir = dir;
        this.angle = 0;
    }
    copy() {
        return new Move(this.x, this.y, this.z, this.dir);
    }

    reverse() {
        this.dir *= -1;
    }
    start() {
        this.animating = true;
        this.finished = false;
    }
    update() {
        if (this.animating) {
            this.angle += this.dir * 0.01 * SPEED;
            if (abs(this.angle) > HALF_PI) {
                this.angle = 0;
                this.animating = false;
                this.finished = true;
                if (abs(this.z) > 0) {
                    turnZ(this.z, this.dir);
                } else if (abs(this.x) > 0) {
                    turnX(this.x, this.dir);
                } else if (abs(this.y) > 0) {
                    turnY(this.y, this.dir);
                }
            }
        }
    }
}

function keyPressed() {
    // Apply keyboard input as a single move
    let move = createMoveFromKey(key);
    if (move) {
        this.currentMove = move;
        this.currentMove.start();
        // Reset the sequence when a manual move is made
        this.sequence = [];
    }
}

function createMoveFromKey(key) {
    switch (key) {
        case 'f':
            return new Move(0, 0, 1, 1);
        case 'F':
            return new Move(0, 0, 1, -1);
        case 'b':
            return new Move(0, 0, -1, -1);
        case 'B':
            return new Move(0, 0, -1, 1);
        case 'u':
            return new Move(0, -1, 0, 1);
        case 'U':
            return new Move(0, -1, 0, -1);
        case 'd':
            return new Move(0, 1, 0, -1);
        case 'D':
            return new Move(0, 1, 0, 1);
        case 'L':
            return new Move(-1, 0, 0, 1);
        case 'l':
            return new Move(-1, 0, 0, -1);
        case 'R':
            return new Move(1, 0, 0, -1);
        case 'r':
            return new Move(1, 0, 0, 1);
        default:
            return null;
    }
}

function scrambleCube() {
    // Helper to invert a move (e.g., R -> Ri and Ri -> R)
    function invertMove(move) {
        let invertedMove = move.copy();
        invertedMove.dir *= -1;
        return invertedMove;
    }

    // Optimization 1: R, R, R --> Ri
    function applyRepeatThreeOptimization(moves) {
        let i = 0;
        while (i < moves.length - 2) {
            if (moves[i].x === moves[i + 1].x && moves[i].y === moves[i + 1].y && moves[i].z === moves[i + 1].z &&
                moves[i].x === moves[i + 2].x && moves[i + 1].y === moves[i + 2].y && moves[i + 2].z === moves[i + 2].z &&
                moves[i].dir === moves[i + 1].dir && moves[i].dir === moves[i + 2].dir) {
                // Replace three identical moves with one inverse move
                moves.splice(i, 3, invertMove(moves[i]));
            } else {
                i++;
            }
        }
    }

    // Optimization 2: R Ri --> <nothing>
    function applyDoUndoOptimization(moves) {
        let i = 0;
        while (i < moves.length - 1) {
            if (moves[i].x === moves[i + 1].x && moves[i].y === moves[i + 1].y && moves[i].z === moves[i + 1].z &&
                moves[i].dir === -moves[i + 1].dir) {
                // Remove the do-undo pair
                moves.splice(i, 2);
            } else {
                i++;
            }
        }
    }

    // Full optimization routine combining all strategies
    function optimizeMoves(moves) {
        let optimized = [...moves];
        let changed = true;
        while (changed) {
            let beforeOptimizationLength = optimized.length;

            // Apply optimizations
            applyRepeatThreeOptimization(optimized);
            applyDoUndoOptimization(optimized);

            // Check if further optimization is needed
            changed = optimized.length !== beforeOptimizationLength;
        }
        return optimized;
    }

    let moves = [];
    while (moves.length < moveLimit) {
        // Generate random move sequence
        let tempMoves = [];
        for (let i = 0; i < moveLimit; i++) {
            let move = ALLMOVES[randomInt(ALLMOVES.length)];
            tempMoves.push(move);
        }

        // Optimize the moves
        let optimizedMoves = optimizeMoves(tempMoves);

        // Add the optimized moves to the main list, ensuring we stay within 20 moves
        moves = moves.concat(optimizedMoves).slice(0, moveLimit);
    }

    // At this point, `moves` contains exactly 20 optimized moves
    this.sequence = moves;
    currentMoves = [...this.sequence] // Save current sequence to currentMoves
    this.counter = 0;
    this.currentMove = this.sequence[this.counter];
    this.currentMove.start();
}

function turnZ(idx, dir) {
    for (let cube of CUBES) {
        if (cube.z === idx) {
            let m = new p5.Matrix();
            m.rotate(dir * HALF_PI, [0, 0, 1]);
            m.translate([cube.x, cube.y, 0]); // Adjust to center on the z-axis
            cube.update(m.mat4[12], m.mat4[13], cube.z);
            cube.turnFacesZ(dir);
        }
    }
}

function turnY(idx, dir) {
    for (let cube of CUBES) {
        if (cube.y === idx) {
            let m = new p5.Matrix();
            m.rotate(dir * HALF_PI, [0, -1, 0]);
            m.translate([cube.x, 0, cube.z]);
            cube.update(m.mat4[12], cube.y, m.mat4[14]);
            cube.turnFacesY(dir);
        }
    }
}

function turnX(idx, dir) {
    for (let cube of CUBES) {
        if (cube.x === idx) {
            let m = new p5.Matrix();
            m.rotate(dir * HALF_PI, [1, 0, 0]);
            m.translate([0, cube.y, cube.z]);
            cube.update(cube.x, m.mat4[13], m.mat4[14]);
            cube.turnFacesX(dir);
        }
    }
}

const CUBES = [];
const ALLMOVES = [
    new Move(0, 1, 0, 1),
    new Move(0, 1, 0, -1),
    new Move(0, -1, 0, 1),
    new Move(0, -1, 0, -1),
    new Move(1, 0, 0, 1),
    new Move(1, 0, 0, -1),
    new Move(-1, 0, 0, 1),
    new Move(-1, 0, 0, -1),
    new Move(0, 0, 1, 1),
    new Move(0, 0, 1, -1),
    new Move(0, 0, -1, 1),
    new Move(0, 0, -1, -1)];

let counter = 0;

function setup() {
    createCanvas(500, 500, WEBGL);

    // Generate Rubik's cube cubies
    for (var x = -1; x < 2; x++) {
        for (var y = -1; y < 2; y++) {
            for (var z = -1; z < 2; z++) {
                CUBES.push(new Cubie(x, y, z, CUBES.length));
            }
        }
    }

    // Create a scramble sequence
    this.sequence = [];
    let reverseSequence = [];
    for (let i = 0; i < moveLimit; i++) {
        let move = ALLMOVES[randomInt(ALLMOVES.length)];
        this.sequence.push(move);
        let reverse = move.copy();
        reverse.reverse();
        reverseSequence.push(reverse);
    }

    // Combine the reverse sequence with the original one
    reverseSequence.reverse();
    this.sequence = this.sequence.concat(reverseSequence);

    // Initialize the current move
    this.counter = 0;
    this.currentMove = this.sequence[counter];
}

function draw() {
    background(200);
    orbitControl(5);

    // Set a perspective for better depth perception
    let fov = PI / 3;  // Field of view
    let cameraZ = (height / 2.0) / tan(fov / 2.0);
    perspective(fov, width / height, cameraZ / 10.0, cameraZ * 10.0);

    scale(50);

    this.currentMove.update(); // Update current move

    // Check if the current move is finished
    if (this.currentMove.finished) {
        this.counter++;
        if (this.counter < this.sequence.length) {
            this.currentMove = this.sequence[this.counter];
            this.currentMove.start();
        }
    }

    // Draw the cubes with the current move applied
    for (let cube of CUBES) {
        push();
        if (abs(cube.z) > 0 && cube.z == this.currentMove.z) {
            rotateZ(this.currentMove.angle);
        } else if (abs(cube.x) > 0 && cube.x == this.currentMove.x) {
            rotateX(this.currentMove.angle);
        } else if (abs(cube.y) > 0 && cube.y == this.currentMove.y) {
            rotateY(-this.currentMove.angle);
        }
        cube.draw();
        pop();
    }
}