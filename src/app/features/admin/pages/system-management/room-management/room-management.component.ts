import { Component, OnInit } from '@angular/core';
import { RoomService } from '../../../../../core/services/room.service';

@Component({
  selector: 'app-room-management',
  templateUrl: './room-management.component.html',
  styleUrls: ['./room-management.component.scss']
})
export class RoomManagementComponent implements OnInit {
  isLoading = false;

  constructor(private roomService: RoomService) { }

  ngOnInit(): void {
    // Will implement this component later
  }
} 