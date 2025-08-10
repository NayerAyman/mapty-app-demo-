'use strict';

// & Class (workouts) parent

class Workout {
    date = new Date();
    id = (Date.now() + '').slice(-10);

    constructor(coords, distance, duration) {
        this.coords = coords;
        this.distance = distance;
        this.duration = duration;
        // this.id = (Date.now() + '').slice(-10);
        // this.date = new Date();
    }

    _setDiscription() {
        // prettier-ignore
        const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

        this.discription = `${this.type[0].toUpperCase()}${this.type.slice(1)} on ${months[this.date.getMonth()]
            } ${this.date.getDate()}`;
    }
}

// * workouts childe (running)

class Running extends Workout {
    type = 'running';
    constructor(coords, distance, duration, cadence) {
        super(coords, distance, duration);
        this.cadence = cadence;
        this.pase = this.calcpace();
        this._setDiscription();
    }
    calcpace() {
        this.pase = this.duration / this.distance;
        return this.pase;
    }
}

class Cycling extends Workout {
    type = 'cycling';
    constructor(coords, distance, duration, elevationGain) {
        super(coords, distance, duration);
        this.elevationGain = elevationGain;
        this.speed = this.calcspeed();
        this._setDiscription();
    }
    calcspeed() {
        this.speed = this.distance / (this.duration / 60);
        return this.speed;
    }
}
const run1 = new Running([31, 30], 2, 15, 2000);
const cycling1 = new Cycling([31, 30], 5, 10, 4000);

// //////////////////////////////////////////////////////////////////
const form = document.querySelector('.form');
const containerWorkouts = document.querySelector('.workouts');
const inputType = document.querySelector('.form__input--type');
const inputDistance = document.querySelector('.form__input--distance');
const inputDuration = document.querySelector('.form__input--duration');
const inputCadence = document.querySelector('.form__input--cadence');
const inputElevation = document.querySelector('.form__input--elevation');

//& Class (App)

class App {
    #map;
    #mapEvent;
    #workouts = [];

    zoom = 13;
    constructor() {
        // ^ get position
        this._getPosition();

        // ^ ( veiw the form )  and ( make popup )
        form.addEventListener('submit', this._newWorkout.bind(this));

        // ^ swiching runing and cicling
        inputType.addEventListener('change', this._toggleElevationField);
        // ^  clicks counter
        containerWorkouts.addEventListener('click', this._moveToMarker.bind(this));
        this._renderWorkouts();
    }

    _getPosition() {
        // ^ if posithion exist
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                this._loadMap.bind(this),
                // ^ If no position is found
                function () {
                    Swal.fire({
                        icon: 'error',
                        title: 'Oops...',
                        text: 'allow the location',
                        
                    });
                }
            );
        }
    }

    //^    ( adding the Map )
    _loadMap(position) {
        const { latitude } = position.coords;
        const { longitude } = position.coords;

        const coords = [latitude, longitude];
        this.#map = L.map('map').setView(coords, this.zoom);
        this.#map.on('click', this._showForm.bind(this));
        // ^ map style
        L.tileLayer('https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors',
        }).addTo(this.#map);

        // ^ show the form        // ^ handling clicks on the map

        this.#map.on('click', this._showForm.bind(this));
        // ^ show workouts on map from localstorge
        this.#workouts.forEach(work => this._renderWorkoutMarker(work));
        /////////////////////////////////////////////////////////
    }

    _showForm(mapE) {
        this.#mapEvent = mapE;
        form.classList.remove('hidden');
        inputDistance.focus();
    }

    _hideform() {
        form.style.display = 'none';
        form.classList.add('hidden');
        setTimeout(() => (form.style.display = 'grid'), 500);
        // ^ clearing inputs
        inputDistance.value =
            inputDuration.value =
            inputCadence.value =
            inputElevation.value =
            '';
    }

    // ^ swiching runing and cicling
    _toggleElevationField() {
        inputCadence.closest('.form__row').classList.toggle('form__row--hidden');
        inputElevation.closest('.form__row').classList.toggle('form__row--hidden');
    }

    _newWorkout(e) {
        e.preventDefault();

        const validation = (...inputs) => inputs.every(inp => Number.isFinite(inp));

        const allPositev = (...inputs) => inputs.every(inp => inp > 0);

        // 1 get data from form
        const type = inputType.value;
        console.log(type);

        const distance = +inputDistance.value;
        const duration = +inputDuration.value;
        const { lat, lng } = this.#mapEvent.latlng;
        let workout;
        // 2 check if data valid
        // 3 if workout running, creat running object
        if (type === 'running') {
            const cadence = +inputCadence.value;
            if (
                !validation(distance, duration, cadence) ||
                !allPositev(distance, duration, cadence)
            )
                return Swal.fire({
                backdrop: false,
                icon: "error",
                title: "Oops...",
                text: "write positev Numbers only",
                });
            workout = new Running([lat, lng], distance, duration, cadence);
        }
        // 4 if workout cycling, creat cycling object
        console.log(this.#workouts);

        if (type === 'cycling') {
            const elevation = +inputElevation.value;
            if (
                !validation(distance, duration, elevation) ||
                !allPositev(distance, duration)
            )
                return Swal.fire({
                    backdrop: false,
                icon: "error",
                title: "Oops...",
                text: "write positev Numbers only",
                });
            workout = new Cycling([lat, lng], distance, duration, elevation);
        }

        // 5 Add the new object to workout array
        this.#workouts.push(workout);

        // 6 render workout on map as a marker
        this._renderWorkoutMarker(workout);

        // 6 render workout on the list
        this._insertList(workout);

        // 7 hide the form and clear input fields
        this._hideform();
        // ^set localStorage
        this._setItemsOnLocalStorage();
    }
    _renderWorkoutMarker(workout) {
        // ^ adding the popup
        L.marker(workout.coords)
            .addTo(this.#map)
            .bindPopup(
                L.popup({
                    maxWidth: 300,
                    minWidth: 100,
                    autoClose: false,
                    closeOnClick: false,
                    className: `${workout.type}-popup`,
                })
            )
            .setPopupContent(
                ` ${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'} ${workout.discription} `
            )
            .openPopup();
    }
    _insertList(workout) {
        let html = `
            <li class="workout workout--${workout.type}" data-id=${workout.id}>
                <h2 class="workout__title">${workout.discription}</h2>
                    <div class="workout__details">
                        <span class="workout__icon">${workout.type === 'running' ? '🏃‍♂️' : '🚴‍♀️'
            }</span>
                        <span class="workout__value">${workout.distance}</span>
                        <span class="workout__unit">km</span>
                    </div>
                    <div class="workout__details">
                        <span class="workout__icon">⏱</span>
                        <span class="workout__value">${workout.duration}</span>
                        <span class="workout__unit">min</span>
                    </div>
        `;
        if (workout.type === 'running') {
            html += `
                <div class="workout__details">
                    <span class="workout__icon">⚡️</span>
                    <span class="workout__value">${workout.pase.toFixed(
                1
            )}</span>
                    <span class="workout__unit">min/km</span>
                </div>
                <div class="workout__details">
                    <span class="workout__icon">🦶🏼</span>
                    <span class="workout__value">${workout.cadence}</span>
                    <span class="workout__unit">spm</span>
                </div>
            `;
        }

        if (workout.type === 'cycling') {
            html += `
                <div class="workout__details">
                    <span class="workout__icon">⚡️</span>
                    <span class="workout__value">${workout.speed.toFixed(
                1
            )}</span>
                    <span class="workout__unit">km/h</span>
                </div>
                <div class="workout__details">
                    <span class="workout__icon">⛰</span>
                    <span class="workout__value">${workout.elevationGain}</span>
                    <span class="workout__unit">m</span>
                </div>  
            `;
        }
        form.insertAdjacentHTML('afterend', html);
    }
    _moveToMarker(e) {
        const workoutEl = e.target.closest('.workout');
        if (!workoutEl) return;

        const workout = this.#workouts.find(
            work => work.id === workoutEl.dataset.id
        );

        this.#map.setView(workout.coords, this.zoom, {
            animate: true,
            pan: {
                duration: 1,
            },
        });
    }
    _setItemsOnLocalStorage() {
        localStorage.setItem('workouts', JSON.stringify(this.#workouts));
    }
    _renderWorkouts() {
        const data = localStorage.getItem('workouts');

        if (!data) return;
        this.#workouts = JSON.parse(data);
        console.log(this.#workouts );
        

        this.#workouts.forEach(work => this._insertList(work));
    }

    _reset() {
        localStorage.removeItem('workouts');
    }


}

const app = new App();
